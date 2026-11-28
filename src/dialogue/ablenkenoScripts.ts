import type { Script } from './Dialogue';

// Ablenkeno's cinema mission. The REASON he gets kicked out is never revealed
// (user's decision): the scene cuts away right before, and everyone refuses to explain.

export const CASHIER = 'كاشير السينما';
export const USHER = 'أمن السينما';
export const DATE = 'اللي معاه';

export const AB_ARRIVE: Script = [
  { speaker: '', text: 'السينما. Ablenkeno لابس أحسن تيشيرت عنده، وفي إيده بيبسي، وجنبه حد.', auto: 2.2 },
  { speaker: DATE, text: 'أخيرًا جينا السينما سوا.' },
  { speaker: 'Ablenkeno', text: 'آه. والمرة دي هنتفرج على الفيلم للآخر.', expression: 'happy' },
  { speaker: DATE, text: 'المرة دي؟ هو حصل إيه المرة اللي فاتت؟' },
  { speaker: 'Ablenkeno', text: '…ماتفتحيش الموضوع ده.', expression: 'annoyed' },
  { speaker: '', text: 'اقطع التذاكر، هات الحاجات، واقعد في الكرسي. وحاول متتطردش.' },
];

export const AB_TICKETS: Script = [
  { speaker: CASHIER, text: 'تذكرتين لـ "حب في الزنزانة"؟' },
  { speaker: CASHIER, text: '(يبص في الكمبيوتر… ويبص لـ Ablenkeno… ويبص في الكمبيوتر تاني)', auto: 2.2 },
  { speaker: CASHIER, text: 'إنت… إنت اللي…' },
  { speaker: 'Ablenkeno', text: 'لا. ده واحد شبهي.', expression: 'shocked' },
  { speaker: CASHIER, text: '…ماشي. صف G، كرسي ٧ و٨. وربنا يستر.' },
];

export const AB_SNACKS: Script = [
  { speaker: 'Ablenkeno', text: 'فشار كبير، و… بيبسي.' },
  { speaker: CASHIER, text: 'إنت معاك بيبسي في إيدك أصلًا.' },
  { speaker: 'Ablenkeno', text: 'دي للطريق. عايز بيبسي للفيلم.' },
  { speaker: CASHIER, text: 'وللتريلر؟' },
  { speaker: 'Ablenkeno', text: 'كويس إنك فكرتني. اتنين.', expression: 'happy' },
];

export const AB_SEATED: Script = [
  { speaker: '', text: '(الأنوار بتطفي. الفيلم بيبدأ.)', auto: 1.6 },
  { speaker: DATE, text: 'متعملش صوت بقى، الناس هنا بتزعق على أي حاجة.' },
  { speaker: 'Ablenkeno', text: 'أنا؟ صوت؟ أنا ساكت خالص.' },
  { speaker: '', text: '(الفشار مقرمش جدًا… والبيبسي لسه مقفول…)', auto: 1.8 },
];

export function abKickedOut(quiet: boolean): Script {
  return [
    ...(quiet ? [
      { speaker: '', text: '(الفيلم خلص تقريبًا. Ablenkeno كان هادي طول الوقت. إنجاز تاريخي.)', auto: 2.2 },
      { speaker: 'Ablenkeno', text: 'شايفة؟ قلتلك المرة دي غير.', expression: 'happy' as const },
      { speaker: '', text: '(…وبعدين، في آخر دقيقتين…)', auto: 2 },
    ] : [
      { speaker: '', text: '(…)', auto: 1.4 },
    ]),
    { speaker: '', text: '■■■■■■■■■■■■■■■■', auto: 1.6, sfx: 'fail' },
    { speaker: '', text: '(بعد دقيقتين. قدام باب السينما.)', auto: 1.8 },
    { speaker: USHER, text: 'وماتجيش هنا تاني. إنت فاهم ليه.', expression: 'annoyed' },
    { speaker: 'Ablenkeno', text: 'بس أنا عملت إيه؟!', expression: 'shocked' },
    { speaker: USHER, text: 'إنت عارف عملت إيه.' },
    { speaker: DATE, text: '…أنا مش هحكي لحد. ولا إنت.' },
    { speaker: 'Ablenkeno', text: '(يفتح البيبسي الأخير بهدوء)', auto: 1.6 },
    { speaker: '', text: 'وهكذا… اتطرد Ablenkeno من السينما. تاني. وعلى رأي Ablenkeno: ماتفتحش الموضوع ده.' },
  ];
}

export const AB_IDLE: Script[] = [
  [{ speaker: USHER, text: 'أنا عيني عليك من أول ما دخلت.' }],
  [{ speaker: CASHIER, text: 'لو احتجت حاجة… خلي حد تاني يطلبها.' }],
];
