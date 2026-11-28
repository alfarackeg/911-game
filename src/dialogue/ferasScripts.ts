import type { Script } from './Dialogue';

// Feras's mission (fictional, comedic military setting). Egyptian Arabic.
export const SGT = 'الشاويش (خيالي)';

export const FR_ARRIVE: Script = [
  { speaker: '', text: 'المعسكر. الساعة ٦ الصبح. الشمس لسه صاحية، والشاويش صاحي من امبارح.', auto: 2.2 },
  { speaker: SGT, text: 'صفاااا! انتباه! كل واحد في مكانه في الطابور! عندك ١٥ ثانية!', expression: 'annoyed', sfx: 'ring' },
  { speaker: 'Feras', text: '١٥ ثانية؟ ده أنا لسه بلبس الشراب التاني.', expression: 'shocked' },
];

export const FR_LINE_OK: Script = [
  { speaker: SGT, text: 'كويس. وقفة مظبوطة. متتعودش.' },
  { speaker: SGT, text: 'دلوقتي الورق اللي في الساحة ده كله يتكنس. أربع كوم. يلا!' },
  { speaker: 'Feras', text: 'الشجر بيوقّع ورق أكتر ما أنا بكنس.' },
];

export const FR_LINE_LATE: Script = [
  { speaker: SGT, text: 'متأخر! الطابور ده مش مستنيك! ساعتين من إجازتك راحوا!', expression: 'annoyed' },
  { speaker: 'Feras', text: 'ساعتين؟ دي الإجازة كلها ٤٨ ساعة!', expression: 'shocked' },
  { speaker: SGT, text: 'بقوا ٤٦. ودلوقتي اكنس الساحة. أربع كوم.' },
];

export const FR_SWEPT: Script = [
  { speaker: SGT, text: 'خمس دقايق راحة. وممنوع الموبايلات. أي موبايل هشوفه هيبقى بتاعي.' },
  { speaker: '', text: '(موبايل Feras بيهز في جيبه: Nasr كاتب على الجروب "كله يأكد إنه جاي!")', sfx: 'ring' },
  { speaker: 'Feras', text: 'لازم أرد "تمام"… على الموبايل أبو زراير… من غير ما الشاويش يشوفني.' },
  { speaker: 'Feras', text: 'اقعد على الدكة واكتبها. tamam. خمس حروف. حرب خمس حروف.' },
];

export const FR_DONE_OK: Script = [
  { speaker: '', text: '(اتبعتت: "tamam")', sfx: 'success', auto: 1.4 },
  { speaker: SGT, text: 'بتعمل إيه عندك؟', expression: 'annoyed' },
  { speaker: 'Feras', text: 'بستريح يا شاويش. زي ما حضرتك قلت.' },
  { speaker: SGT, text: '…ماشي. الراحة خلصت.' },
  { speaker: '', text: '(بعد ٣ ساعات على الجروب) Nasr: "Feras رد بـ tamam… احنا خلاص روّحنا يا Feras."', auto: 3 },
];

export function frDoneCaught(strikes: number): Script {
  return [
    { speaker: SGT, text: 'إيه ده اللي في إيدك؟! موبايل؟!', expression: 'shocked' },
    { speaker: 'Feras', text: 'ده… ده كشاف يا شاويش.' },
    { speaker: SGT, text: `كشاف؟ ${strikes > 2 ? 'ده التالت مرة! ' : ''}طب نوّر بيه وإنت بتكنس الساحة تاني.`, expression: 'annoyed' },
    { speaker: '', text: '(الرسالة ما اتبعتتش. الجروب لسه مستني الـ tamam بتاعة Feras… للأبد.)', auto: 2.6 },
  ];
}

export const FR_IDLE: Script[] = [
  [{ speaker: SGT, text: 'إنت لسه واقف؟ الساحة مش هتكنس نفسها.' }],
  [{ speaker: SGT, text: 'لما أقول انتباه، يعني انتباه. مش انتباه وموبايل.' }],
];
