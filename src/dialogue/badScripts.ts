import type { Script } from './Dialogue';

export const CLIENT = 'العميل (عم شوقي)';

export const BD_ARRIVE: Script = [
  { speaker: '', text: 'أوضة bad. الماك شغال، الرندر شغال، والتكييف هو الحاجة الوحيدة اللي مرتاحة.', auto: 2.2 },
  { speaker: '', text: '(الآيفون بيرن)', sfx: 'ring', auto: 1 },
  { speaker: CLIENT, text: 'يا أستاذ bad! الإعلان بتاع المحل لازم يتسلم النهارده. الساعة ٥. ولا دقيقة زيادة.' },
  { speaker: 'bad', text: 'حاضر يا عم شوقي. البريف معايا.' },
  { speaker: CLIENT, text: 'وعايزه "يفرقع". فاهم؟ يفرقع.' },
  { speaker: 'bad', text: '…فاهم.', expression: 'annoyed' },
  { speaker: '', text: 'اقعد على الماك وخلّص الإعلان قبل الديدلاين.' },
];

export const BD_IDLE: Script[] = [
  [{ speaker: 'bad', text: 'الرندر فاضل له ٣ دقايق. من امبارح.' }],
  [{ speaker: 'bad', text: 'لو حد خبط على الباب، أنا مش هنا. أنا في الرندر.' }],
];

export function bdResult(onTime: boolean, both: boolean): Script {
  return [
    { speaker: '', text: '(اتبعت الفيديو)', sfx: 'success', auto: 1.2 },
    { speaker: CLIENT, text: onTime ? 'وصل! حلو يا أستاذ bad… حلو أوي.' : 'وصل متأخر بس حلو. خليها عليا المرة دي.', expression: 'happy' },
    ...(both ? [{ speaker: CLIENT, text: 'واللوجو! أكبر وأصغر في نفس الوقت! إنت فنان!', expression: 'happy' as const }] : []),
    { speaker: CLIENT, text: 'بس عندي ملحوظة صغيرة…' },
    { speaker: 'bad', text: '…', expression: 'shocked', auto: 1.4 },
    { speaker: CLIENT, text: 'هبعتلك ٢٧ ملحوظة على الواتساب. صوت.' },
    { speaker: 'bad', text: 'ريكورد ٢٧ دقيقة؟', expression: 'annoyed' },
    { speaker: CLIENT, text: 'وبكرة الصبح عايز النسخة الجديدة. سلام!' },
    { speaker: '', text: '(الرندر رجع ٩٩٪.)', auto: 1.8 },
  ];
}
