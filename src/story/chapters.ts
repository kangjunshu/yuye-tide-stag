export interface ChapterVignette {
  id: number;
  code: string;
  name: string;
  isDay: boolean;
  line: string;
  interactLine: string;
  cue: string;
}

export const CHAPTER_VIGNETTES: ChapterVignette[] = [
  {
    id: 0,
    code: '01',
    name: '霜窑',
    isDay: true,
    line: '霜降北海，天青瓷鹿在听风铃下初醒。',
    interactLine: '铃声掠过冰裂釉面，冬樱落了第一瓣。',
    cue: '轻触风铃或瓷鹿 · 滚轮向下观潮',
  },
  {
    id: 1,
    code: '02',
    name: '惊梅',
    isDay: false,
    line: '微光渐暗，斜枝梅樱与金角同开。',
    interactLine: '花瓣借着晚风，从鹿角飘向水岸。',
    cue: '轻触花枝或瓷鹿摇落梅樱',
  },
  {
    id: 2,
    code: '03',
    name: '星窗',
    isDay: false,
    line: '霜格尽数背转，一道金漆月门自河面升起。',
    interactLine: '月门泛起细金流光，鹿影踏向星窗。',
    cue: '轻触月门唤鹿穿行',
  },
  {
    id: 3,
    code: '04',
    name: '花径',
    isDay: false,
    line: '霜退水明，九块青石汀步浮出浅岸，落满梅樱。',
    interactLine: '瓷鹿沿青石缓步，蹄下只荡开一圈细纹。',
    cue: '轻点青石花径唤鹿同行',
  },
  {
    id: 4,
    code: '05',
    name: '渡灯',
    isDay: false,
    line: '月色铺满河面，十四盏莲花纸灯顺流而下。',
    interactLine: '新放的莲灯亮起，瓷鹿循光踏水而来。',
    cue: '轻点河面放一盏莲灯',
  },
  {
    id: 5,
    code: '06',
    name: '极光',
    isDay: false,
    line: '星窗消融，两百缕浮光与双金星环映亮河潮。',
    interactLine: '指尖划开光丝，金角与流光同频轻颤。',
    cue: '轻扫夜空拨动极光 · 轻触落樱',
  },
  {
    id: 6,
    code: '07',
    name: '观潮',
    isDay: false,
    line: '霜落听潮，万物生光。',
    interactLine: '霜落听潮，万物生光。',
    cue: '轻触鹿角仍可落樱',
  },
];

export const ESSAY_TITLE = '观潮手记';
export const ESSAY_SUBTITLE = '一只在冬夜醒来的天青瓷鹿 · 冬至后三日';

export interface EssaySection {
  heading: string;
  body: string;
}

export const ESSAY_SECTIONS: EssaySection[] = [
  {
    heading: '一、开片与金缮',
    body: '宋人的汝窑总喜欢在出窑后等待一阵细小的脆响。温度跌落，釉面比胎体收缩得更快，于是裂出像初冬薄冰一样的纹路。人们并不急着丢弃这些裂痕，反而用生漆调上金粉，把缺口重新勾连起来。一只瓷鹿若是太完整，便显得冷清；唯有留着金缮细线的器物，才像真正穿过了一个冬天。',
  },
  {
    heading: '二、斜枝梅樱',
    body: '北方霜重时节，原本不该有花。可我们替它塑出两枝细长的金角时，总觉得空落落的，像冬夜里少了某种轻声的回应。于是枝头挂起带缺口的五瓣冬樱与梅花，颜色取浅粉、初雪和一点月光白。手指轻触花枝或鹿身，花瓣会借着海岸的风，慢慢落在湿润的青石汀步上。',
  },
  {
    heading: '三、汀步与莲灯',
    body: '夜潮褪去霜雪，水面像一面微亮的墨蓝铜镜。浅岸浮出九块青石汀步，瓷鹿沿着石径四拍缓步，既不悬空也不喧哗。河面上飘着十四盏六瓣莲花纸灯，每多放一盏，水纹便只荡开极克制的一圈银弧，再慢慢散回夜色里。',
  },
  {
    heading: '四、子时观潮',
    body: '真正的潮水很少喧哗。屏幕前停留的这几分钟，不必急着点击下一章；只需轻轻拨动风铃、摇落斜枝梅樱，或是放一盏莲灯顺流而下，这一刻的潮信就已经来过了。',
  },
];

export interface ArtifactNote {
  chapterIdx: number;
  title: string;
  material: string;
  desc: string;
}

export const ARTIFACT_NOTES: ArtifactNote[] = [
  {
    chapterIdx: 0,
    title: '天青金缮瓷鹿',
    material: '汝窑天青釉 · 24K 金缮 · 冰裂开片',
    desc: '二十二朵手工五瓣冬樱栖于鹿角，四拍缓步沿青石行进时，玉牌流苏随之轻摆。',
  },
  {
    chapterIdx: 0,
    title: '天青金漆听风铃',
    material: '天青釉钟帽 · 赤金丝绳 · 玉质风牌',
    desc: '悬于冬岸高处，轻触即可触发阻尼钟摆摇曳，唤来第一阵冬樱微风。',
  },
  {
    chapterIdx: 1,
    title: '斜出梅樱枝',
    material: '墨色枝干 · 五瓣梅樱 · 浮风花瓣',
    desc: '暮色里斜探入画，花瓣随海风缓缓落向浅岸，轻触花枝可摇落满径芳雪。',
  },
  {
    chapterIdx: 2,
    title: '水中金漆月门',
    material: '仿古金漆 · 淡青琉璃内环 · 玄玉莲座',
    desc: '随星窗翻面自月夜河面升起，轻触门环泛起细金流光并唤鹿穿门而过。',
  },
  {
    chapterIdx: 4,
    title: '青石汀步与莲灯',
    material: '湿润青石 · 六瓣宣纸莲灯 · 暖金灯芯',
    desc: '九块汀步托起瓷鹿行径，十四盏莲灯浮于微光河面，轻点河面可再置最多三盏。',
  },
  {
    chapterIdx: 5,
    title: '极光星轨金环',
    material: '拉丝赤金细环 · 浮光丝缕',
    desc: '两百缕光学丝线自河潮升起，双金星环随视角轻倾反向缓旋。',
  },
];
