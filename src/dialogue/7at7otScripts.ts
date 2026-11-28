import type { Script } from './Dialogue';

export const HER = 'حبيبته (على التليفون)';

export const HT_INTRO: Script = [
  { speaker: '', text: '7at7ot. التليفون على ودنه من الصبح. زي كل يوم.', auto: 2 },
  { speaker: HER, text: 'إنت فين؟' },
  { speaker: '7at7ot', text: 'معاكي يا حبيبتي، معاكي.' },
  { speaker: '', text: '(رسالة من Nasr: "هات طلبات الشلة من كشك عم حمدي: بيبسي لـ Ablenkeno، لب، وشاحن ليك. وتعالى القهوة.")', sfx: 'ring' },
  { speaker: '7at7ot', text: 'ثانية بس يا حبيبتي… لا مش بكلم حد… لا والله.' },
  { speaker: '', text: 'روح الكشك وهات الطلبات، ورد على رسايلها في الطريق (1/2/3). لو زعلت، هتقفل في وشك.' },
];

export const HT_HANGUP: Script = [
  { speaker: HER, text: 'خلاص. مش عايزة أتكلم.', expression: 'annoyed' },
  { speaker: '', text: '(قفلت السكة)', sfx: 'fail', auto: 1.2 },
  { speaker: '7at7ot', text: 'ألو؟ ألو؟! … (بيرن تاني) يا حبيبتي، الشبكة وحشة، والله الشبكة.', expression: 'shocked' },
  { speaker: HER, text: '…ماشي. بس متعملهاش تاني.' },
];

export const HT_ITEMS = [
  { name: 'بيبسي لـ Ablenkeno', line: 'تلاتة بيبسي؟ لا خليها واحدة، Ablenkeno هيشتري الباقي لوحده.' },
  { name: 'لب', line: 'لب سوري ولا أبيض؟ … هات الاتنين، الشلة مش بتتفق على حاجة.' },
  { name: 'شاحن', line: 'شاحن! أخيرًا. البطارية كانت بتقول الشهادة.' },
];

export function htDone(hangups: number): Script {
  return [
    { speaker: '7at7ot', text: 'الطلبات أهي يا جماعة. بيبسي، لب، وشاحن.' },
    { speaker: 'Nasr', text: 'إنت مشيت كل ده والتليفون على ودنك؟' },
    { speaker: '7at7ot', text: 'آه. (للتليفون) لا يا حبيبتي، ده Nasr.' },
    { speaker: HER, text: 'مين Nasr؟' },
    { speaker: '7at7ot', text: '…محدش مهم.' },
    { speaker: 'Nasr', text: 'محدش مهم؟! تاني؟!', expression: 'shocked' },
    ...(hangups > 0 ? [{ speaker: 'Nasr', text: `وقفلت في وشك ${hangups} مرة على الطريق؟ إحنا سامعين كل حاجة.` }] : []),
  ];
}

export interface Msg { text: string; replies: { text: string; effect: number }[] }

// effect: change to her "upset" meter (negative = happier)
export const HT_MSGS: Msg[] = [
  { text: 'إنت فين؟', replies: [{ text: 'في الشارع، رايح الكشك ❤️', effect: -10 }, { text: 'فين إيه؟', effect: 5 }, { text: 'مشغول شوية', effect: 20 }] },
  { text: 'بتعمل إيه؟', replies: [{ text: 'بشتري لب', effect: 5 }, { text: 'بفكر فيكي', effect: -12 }, { text: 'ولا حاجة', effect: 20 }] },
  { text: 'ليه مردتش بسرعة؟', replies: [{ text: 'إيه ده؟ إنتي كنتي بتكلميني؟', effect: 25 }, { text: 'كنت بعدّي الشارع 😅', effect: -8 }, { text: 'رديت أهو', effect: 5 }] },
  { text: 'إنت زهقت مني؟', replies: [{ text: 'ليه بتقولي كده؟', effect: 5 }, { text: 'شوية', effect: 30 }, { text: 'مستحيل ❤️', effect: -12 }] },
  { text: 'صحابك تاني؟', replies: [{ text: 'آه، وإيه يعني', effect: 25 }, { text: 'طلبات بس وراجعلك', effect: 0 }, { text: '٥ دقايق وأنا معاكي ❤️', effect: -10 }] },
  { text: 'ابعتلي صورتك دلوقتي', replies: [{ text: 'حاضر 📸', effect: -10 }, { text: 'ليه؟', effect: 20 }, { text: 'أنا في الشارع!', effect: 5 }] },
  { text: '"ماشي"', replies: [{ text: 'ماشي إيه؟ 😟', effect: -5 }, { text: 'ماشي', effect: 25 }, { text: 'إنتي زعلانة؟', effect: 0 }] },
];
