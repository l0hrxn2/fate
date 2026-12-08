// 10천간 캐릭터와 음양 분위기에 따른 유형 문구
import type { Element, YinYangMood } from './saju';

export interface StemType {
  file: string;
  hanja: string;
  ko: string;
  element: Element;
  polarity: '양' | '음';
  symbol: string;
  color: string;
  /** 음양 분위기별 유형 이름 */
  titles: Record<YinYangMood, string>;
  summary: string;
  keywords: string[];
  strengths: string;
  advice: string;
}

export const STEM_TYPES: StemType[] = [
  {
    file: 'gap', hanja: '甲', ko: '갑', element: 'wood', polarity: '양', symbol: '큰 나무', color: '#2E7D32',
    titles: { yang: '하늘로 뻗는 큰 나무', yin: '깊이 뿌리내린 큰 나무', balanced: '사계절을 품은 큰 나무' },
    summary: '곧게 위로 자라는 나무처럼, 한번 정한 방향으로 꾸준히 나아가는 사람이에요. 주변 사람들이 자연스럽게 기대고 싶어 하는 든든함이 있어요.',
    keywords: ['개척', '책임감', '곧음'],
    strengths: '처음 길을 여는 일, 사람들을 이끌고 기준을 세우는 일에 강해요.',
    advice: '부러지지 않으려면 가끔은 바람에 휘어지는 유연함도 필요해요.',
  },
  {
    file: 'eul', hanja: '乙', ko: '을', element: 'wood', polarity: '음', symbol: '꽃과 덩굴', color: '#8BC34A',
    titles: { yang: '햇살 향해 피는 꽃', yin: '조용히 감기는 덩굴', balanced: '바람에 춤추는 들꽃' },
    summary: '어디서든 틈을 찾아 피어나는 꽃처럼, 상황에 맞춰 유연하게 길을 찾는 사람이에요. 부드럽지만 쉽게 꺾이지 않는 생명력이 있어요.',
    keywords: ['유연함', '적응력', '친화력'],
    strengths: '사람 사이를 잇고, 낯선 환경에서도 금방 자리를 잡아요.',
    advice: '남에게 맞추느라 내 마음을 잊지 않도록, 나만의 햇살을 챙기세요.',
  },
  {
    file: 'byeong', hanja: '丙', ko: '병', element: 'fire', polarity: '양', symbol: '태양', color: '#FF8A00',
    titles: { yang: '한낮의 태양', yin: '구름 뒤의 태양', balanced: '떠오르는 아침 해' },
    summary: '모두를 고루 비추는 태양처럼 밝고 솔직한 사람이에요. 있는 그대로를 드러내는 당당함이 주변을 환하게 만들어요.',
    keywords: ['열정', '솔직함', '긍정'],
    strengths: '분위기를 띄우고, 사람들에게 힘과 용기를 줘요.',
    advice: '너무 뜨거우면 주변이 지칠 수 있어요. 쉬어 가는 노을의 시간도 필요해요.',
  },
  {
    file: 'jeong', hanja: '丁', ko: '정', element: 'fire', polarity: '음', symbol: '촛불', color: '#B0203A',
    titles: { yang: '활활 타는 모닥불', yin: '고요한 촛불', balanced: '밤길을 밝히는 등불' },
    summary: '어둠 속에서 한 사람을 따뜻하게 비추는 촛불 같은 사람이에요. 섬세한 배려와 깊은 집중력이 있어요.',
    keywords: ['따뜻함', '섬세함', '집중력'],
    strengths: '한 가지에 깊이 몰입하고, 가까운 사람을 세심하게 챙겨요.',
    advice: '남을 비추느라 내 심지가 닳지 않게, 스스로를 아끼는 시간을 가지세요.',
  },
  {
    file: 'mu', hanja: '戊', ko: '무', element: 'earth', polarity: '양', symbol: '큰 산', color: '#A0522D',
    titles: { yang: '우뚝 솟은 큰 산', yin: '안개 낀 깊은 산', balanced: '모두를 품는 큰 산' },
    summary: '흔들리지 않는 큰 산처럼 묵직하고 믿음직한 사람이에요. 말보다 존재 자체로 주변에 안정감을 줘요.',
    keywords: ['신뢰', '포용력', '듬직함'],
    strengths: '중심을 잡고, 갈등 속에서도 모두를 아우르는 역할을 해요.',
    advice: '산도 계절마다 옷을 갈아입어요. 변화를 너무 두려워하지 마세요.',
  },
  {
    file: 'gi', hanja: '己', ko: '기', element: 'earth', polarity: '음', symbol: '논밭', color: '#F5D55B',
    titles: { yang: '햇살 가득한 들판', yin: '촉촉한 텃밭', balanced: '풍요로운 논밭' },
    summary: '씨앗을 품어 키워 내는 기름진 땅처럼, 사람과 일을 돌보고 길러 내는 사람이에요. 실속 있고 현실적인 감각이 있어요.',
    keywords: ['돌봄', '실속', '꼼꼼함'],
    strengths: '사람을 키우고, 작은 것을 차곡차곡 모아 결실로 만들어요.',
    advice: '다른 사람을 키우는 만큼 내 안의 씨앗에도 물을 주세요.',
  },
  {
    file: 'gyeong', hanja: '庚', ko: '경', element: 'metal', polarity: '양', symbol: '강철', color: '#6E7F8D',
    titles: { yang: '번뜩이는 강철', yin: '단단한 원석', balanced: '단련된 무쇠' },
    summary: '단단한 쇠처럼 결단력 있고 의리 있는 사람이에요. 옳다고 믿는 일에는 망설임 없이 나서요.',
    keywords: ['결단력', '의리', '추진력'],
    strengths: '복잡한 문제를 단칼에 정리하고, 맡은 일을 끝까지 해내요.',
    advice: '날이 너무 서면 나도 다칠 수 있어요. 부드러운 말 한마디를 곁들여 보세요.',
  },
  {
    file: 'sin', hanja: '辛', ko: '신', element: 'metal', polarity: '음', symbol: '보석', color: '#B39DDB',
    titles: { yang: '빛나는 보석', yin: '감춰진 원석 속 보석', balanced: '세공된 보석' },
    summary: '정교하게 다듬어진 보석처럼 섬세하고 감각적인 사람이에요. 디테일을 놓치지 않는 눈과 자기만의 기준이 있어요.',
    keywords: ['감각', '완벽주의', '자존감'],
    strengths: '아름다운 것을 알아보고, 결과물을 반짝이게 다듬어요.',
    advice: '흠 없는 보석은 없어요. 조금 덜 완벽해도 충분히 빛나요.',
  },
  {
    file: 'im', hanja: '壬', ko: '임', element: 'water', polarity: '양', symbol: '바다', color: '#1A2A80',
    titles: { yang: '파도치는 넓은 바다', yin: '깊고 고요한 바다', balanced: '모든 물이 모이는 바다' },
    summary: '모든 강물을 받아들이는 바다처럼 넓고 자유로운 사람이에요. 큰 그림을 보는 시야와 지혜가 있어요.',
    keywords: ['자유', '포용', '지혜'],
    strengths: '다양한 사람과 생각을 받아들이고, 새로운 흐름을 만들어요.',
    advice: '물길이 너무 넓으면 흩어지기 쉬워요. 가끔은 한 곳에 머물러 보세요.',
  },
  {
    file: 'gye', hanja: '癸', ko: '계', element: 'water', polarity: '음', symbol: '비와 이슬', color: '#7FD3F7',
    titles: { yang: '반짝이는 여름 소나기', yin: '새벽의 맑은 이슬', balanced: '촉촉한 봄비' },
    summary: '메마른 땅을 적시는 비처럼 조용히 스며들어 마음을 살피는 사람이에요. 직관이 뛰어나고 공감 능력이 깊어요.',
    keywords: ['직관', '공감', '순수함'],
    strengths: '말하지 않아도 마음을 읽고, 필요한 순간에 조용히 힘이 돼요.',
    advice: '남의 감정에 너무 젖지 않도록, 나를 말리는 햇볕도 쬐어 주세요.',
  },
];

export const MOOD_INFO: Record<YinYangMood, { label: string; sky: string; description: string }> = {
  yang: {
    label: '양기 우세',
    sky: '낮',
    description: '밖으로 뻗는 양의 기운이 더 많아요. 드러내고 움직이고 시작하는 힘이 강해요.',
  },
  yin: {
    label: '음기 우세',
    sky: '밤',
    description: '안으로 모이는 음의 기운이 더 많아요. 생각하고 품고 깊어지는 힘이 강해요.',
  },
  balanced: {
    label: '음양 균형',
    sky: '노을',
    description: '양과 음의 기운이 똑같이 4개씩이에요. 상황에 따라 나서고 물러서는 조화로운 힘이 있어요.',
  },
};
