import type { Script } from './Dialogue';

export const PROF = 'الدكتور';

export const DI_ARRIVE: Script = [
  { speaker: '', text: 'الجامعة. يوم الامتحان. Diablo جاي بثقة واحد ذاكر… وهو مذاكرش.', auto: 2.2 },
  { speaker: PROF, text: 'الامتحان بعد شوية. اللي معاه ورق يحطه برّه. واللي مش معاه ورق… ربنا معاه.' },
  { speaker: 'Diablo', text: 'أنا كان معايا ورق المحاضرات… كان.', expression: 'shocked' },
  { speaker: 'Diablo', text: 'تلات ورقات. واحدة طارت، وواحدة اتسلفت، وواحدة مش فاكر.' },
  { speaker: '', text: 'دوّر على ورق المحاضرة (اختياري، بس كل ورقة فيها إجابات). ولما تجهز، اقعد على الدكة بتاعتك.' },
];

export const DI_PAGE = [
  'لقيت ورقة! مكتوب فيها… "إحصاء". حلو، عرفنا اسم المادة.',
  'ورقة تانية! عليها بقعة شاي وإجابة سؤال. البقعة أوضح من الإجابة.',
  'الورقة التالتة! كانت مستخبية ورا الماكينة. زيي بالظبط يوم المحاضرة.',
];

export interface Question { q: string; options: string[]; answer: number; page: number }

export const DI_QUESTIONS: Question[] = [
  { q: 'اذكر اسم المادة اللي بتمتحن فيها دلوقتي.', options: ['إحصاء', 'مش متأكد… هو الورق مكتوب عليه إيه؟', 'المادة اللي الدكتور بيحبها'], answer: 0, page: 0 },
  { q: 'لو عندك ١٢ محاضرة وحضرت ٠، نسبة حضورك كام؟', options: ['١٠٠٪ روحانيًا', '٠٪', 'حسب مزاج الدكتور'], answer: 1, page: 1 },
  { q: 'عرّف الانحراف المعياري.', options: ['اللي حصل لمستقبلي', 'مقياس لتشتت البيانات حوالين المتوسط', 'انحراف الدكتور عن المنهج'], answer: 1, page: 2 },
  { q: 'الدكتور قال الامتحان "من أول المنهج لآخره". فين المنهج؟', options: ['في المكتبة', 'مع الدكتور', 'محدش يعرف، ودي الإجابة الصح'], answer: 2, page: 0 },
  { q: 'إيه أحسن وقت تبدأ فيه مذاكرة؟', options: ['من أول الترم', 'ليلة الامتحان', 'وإنت قاعد في الامتحان'], answer: 0, page: 1 },
];

export function diResult(score: number): Script {
  const pass = score >= 3;
  return [
    { speaker: PROF, text: 'الورق يتسلم. القلم ينزل. والدموع تتأجل لبرّه.' },
    { speaker: '', text: `(النتيجة: ${score}/5)`, auto: 1.6, sfx: pass ? 'success' : 'fail' },
    ...(pass ? [
      { speaker: PROF, text: 'نجحت يا Diablo. برافو.', expression: 'happy' as const },
      { speaker: 'Diablo', text: 'نجحت؟! أنا؟!', expression: 'shocked' as const },
      { speaker: PROF, text: 'بس متفرحش أوي. ده امتحان مادة تانية. امتحانك إنت بكرة.' },
      { speaker: 'Diablo', text: '…يعني أنا نجحت في مادة مش بتاعتي ومذاكرتش بتاعتي.', expression: 'annoyed' as const },
    ] : [
      { speaker: PROF, text: 'نشوفك الترم الجاي يا Diablo.', expression: 'annoyed' as const },
      { speaker: 'Diablo', text: 'إن شاء الله يا دكتور. هبقى أجيب الورق معايا… لو لقيته.' },
    ]),
  ];
}

export const DI_IDLE: Script[] = [
  [{ speaker: PROF, text: 'أنا شايفك. أنا دايمًا شايفك.' }],
  [{ speaker: PROF, text: 'السؤال اللي مش عاجبك… هو بالظبط اللي هيجيلك.' }],
];
