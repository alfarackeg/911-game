import type { Script } from './Dialogue';
import { NPC } from './scripts';

// Stage 3: Nasr's warehouse mission. Egyptian Arabic. Jokes stay on the premise
// the user gave: Nasr installs warehouse racking, deals with managers and with
// fixing other people's mistakes.

export const WH_ARRIVE: Script = [
  { speaker: '', text: 'المخزن. ريحة حديد، وتراب، وشاي بايت من امبارح.', auto: 2 },
  { speaker: NPC.manager, text: 'أخيرًا يا Nasr! العميل جاي بعد العصر، والرف ده لازم يكون واقف.', expression: 'annoyed' },
  { speaker: 'Nasr', text: 'رف واحد؟ ماشي، ساعة زمن.' },
  { speaker: NPC.manager, text: 'رف واحد… النهارده. وبكرة نتكلم في الأربعين التانيين.' },
  { speaker: 'Nasr', text: 'الأربعين التانيين؟!', expression: 'shocked' },
  { speaker: NPC.manager, text: 'يلا، العلامات على الأرض. قيس الأول، وبعدين العواميد، وبعدين العوارض. ومش عايز لعب.' },
  { speaker: NPC.ragab, text: '(من بعيد) أنا ركّبت اللي قبله على فكرة!' },
  { speaker: 'Nasr', text: '…وده بالظبط اللي مخوّفني.' },
  { speaker: '', text: 'المهمة: ركّب الرف قبل العصر. قيس العلامتين، شيل العواميد، وركّب العوارض.' },
];

export const WH_MEASURED: Script = [
  { speaker: 'Nasr', text: 'العلامة الأولى ٢٤٠ سم… والتانية ٢٤١.' },
  { speaker: 'Nasr', text: 'سنتي زيادة. يعني الأرض نفسها مش مظبوطة. أهلًا بيك في مصر.', expression: 'annoyed' },
  { speaker: NPC.ragab, text: 'أنا اللي رسمتهم.', expression: 'happy' },
  { speaker: 'Nasr', text: 'باين يا عم رجب. باين جدًا.' },
];

export const WH_RAGAB_INTERRUPT: Script = [
  { speaker: NPC.ragab, text: 'يا Nasr! يا Nasr! المفتاح ١٣ فين؟', sfx: 'clank' },
  { speaker: 'Nasr', text: 'في إيدك يا عم رجب.' },
  { speaker: NPC.ragab, text: '…', auto: 1.2 },
  { speaker: NPC.ragab, text: 'آه صح. طب والشاي بتاعي فين؟' },
  { speaker: 'Nasr', text: 'إنت شاربه.', expression: 'annoyed' },
];

export const WH_BEAM_LINES = [
  'عارضة… وواحدة كمان… وأنا لسه مفطرتش.',
  'لو الحديد ده بيتكلم كان قال لي ارحمني.',
  'تِك! سامع الصوت ده؟ ده صوت شغل مظبوط.',
];

export function whInspection(onTime: boolean): Script {
  return [
    { speaker: NPC.manager, text: 'وريني… (يبص من بعيد، ويبص من قريب، ويبص بعين واحدة)' },
    { speaker: NPC.manager, text: 'حلو. بس محتاج يتبعد سنتي لليمين.' },
    { speaker: 'Nasr', text: 'سنتي.', expression: 'annoyed' },
    { speaker: NPC.manager, text: 'سنتي.' },
    { choices: [
      { text: 'حاضر، هبعده سنتي', flag: 'wh_moved', then: [
        { speaker: '', text: '(Nasr بيزق رف وزنه ٣٠٠ كيلو سنتي واحد)', auto: 2, sfx: 'clank' },
        { speaker: NPC.manager, text: 'لا لا لا… رجّعه زي ما كان. كان أحسن.' },
        { speaker: 'Nasr', text: '…', expression: 'annoyed', auto: 1.5 },
        { speaker: 'Nasr', text: 'حاضر يا أستاذ. ربنا يديم الصحة.' },
      ] },
      { text: 'يا أستاذ ده بالمتر، مظبوط', flag: 'wh_argued', then: [
        { speaker: NPC.manager, text: 'المتر بتاعك غلط. أنا عيني متر.', expression: 'annoyed' },
        { speaker: 'Nasr', text: 'عينك فيها سنتي زيادة يا أستاذ.' },
        { speaker: NPC.manager, text: 'بتقول حاجة؟' },
        { speaker: 'Nasr', text: 'بقول الرف جميل.' },
      ] },
      { text: '(اعمل نفسك بتبعده ومتعملش حاجة)', flag: 'wh_faked', then: [
        { speaker: '', text: '(Nasr بيحط إيده على الرف، ويقول "هوب"، ومبيحركش حاجة خالص)', auto: 2.2 },
        { speaker: NPC.manager, text: 'أيوه كده! شفت الفرق؟', expression: 'happy' },
        { speaker: 'Nasr', text: 'شايفه جدًا يا أستاذ. فرق السما من الأرض.', expression: 'happy' },
      ] },
    ] },
    ...(onTime ? [
      { speaker: NPC.manager, text: 'وخلصت قبل العصر كمان. برافو يا Nasr.', expression: 'happy' as const },
      { speaker: NPC.manager, text: 'يبقى بكرة نبدأ في التسعة وتلاتين الباقيين.' },
      { speaker: 'Nasr', text: 'تسعة وتلاتين؟!', expression: 'shocked' as const },
    ] : [
      { speaker: NPC.manager, text: 'العصر أذّن من ساعة يا Nasr. العميل جه ومشي.', expression: 'annoyed' as const },
      { speaker: 'Nasr', text: 'العميل جه؟ طب قال إيه؟' },
      { speaker: NPC.manager, text: 'قال الرف حلو بس محتاج يتبعد سنتي.' },
      { speaker: 'Nasr', text: '…', expression: 'shocked' as const, auto: 1.5 },
    ]),
    { speaker: NPC.ragab, text: 'على فكرة… الرف اللي أنا ركّبته امبارح وقع.' },
    { speaker: 'Nasr', text: 'أنا مروّح.', expression: 'annoyed' },
    { speaker: '', text: 'مهمة Nasr الأولى خلصت. Nasr دلوقتي محتاج قهوة… وإجازة… وواحد غير عم رجب.' },
  ];
}

export const WH_LATE_CALL: Script = [
  { speaker: NPC.manager, text: '(بيزعّق من آخر المخزن) يا Nasr! العصر أذّن! إنت لسه بتقيس؟!', sfx: 'ring', expression: 'annoyed' },
];

export const WH_NOT_NASR: Script = [
  { speaker: NPC.manager, text: 'إنت مين؟ أنا عايز Nasr، مش عايز حد يتفرج.' },
];
