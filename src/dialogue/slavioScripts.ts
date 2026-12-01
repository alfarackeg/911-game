import type { Script } from './Dialogue';

export const DRIVER = 'سواق الميكروباص';
export const OFFICER = 'أمين شرطة (خيالي)';

export const SL_START: Script = [
  { speaker: '', text: 'طنطا. موقف الميكروباص. سلافيو واقف مستني… وده لوحده خطر على المحافظة.', auto: 2.2 },
  { speaker: DRIVER, text: 'القاهرة! القاهرة! نفر واحد وأتحرك!' },
  { speaker: 'Slavio', text: 'أنا النفر!!! يلا بينا!!!', expression: 'happy' },
  { speaker: DRIVER, text: 'اقعد جنب الشباك بس متطلعش راسك.' },
  { speaker: 'Slavio', text: 'حاضر.', expression: 'happy' },
  { speaker: '', text: '(سلافيو ما سمعش الجملة دي في حياته قبل كده.)', auto: 1.8 },
  { speaker: '', text: 'لما تعدّي جنب حد واقف على الرصيف: اضغط E عشان تطلع من الشباك وتسلّم عليه.' },
];

export const SL_CHECKPOINT: Script = [
  { speaker: '', text: '(الميكروباص بيهدّي… كمين.)', sfx: 'ring', auto: 1.4 },
  { speaker: DRIVER, text: 'محدش يتكلم. محدش يتحرك. خصوصًا إنت يا سلافيو.' },
  { speaker: 'Slavio', text: '(فتح الباب ونزل)', expression: 'happy', auto: 1.2 },
  { speaker: DRIVER, text: 'يا نهار أسود.', expression: 'shocked' },
  { speaker: '', text: 'سلافيو هيرقص قدام عربية البوليس. اضغط الأسهم بالترتيب في الوقت.' },
];

export function slAfterDance(good: boolean): Script {
  return good ? [
    { speaker: OFFICER, text: '…', auto: 1.2 },
    { speaker: OFFICER, text: 'ههههه. إنت مين يا ابني؟ اركب اركب، ربنا يسهلك.', expression: 'happy' },
    { speaker: 'Slavio', text: 'أنا سلافيو! من طنطا! سلّم لي على الكمين اللي جاي!', expression: 'happy' },
    { speaker: DRIVER, text: 'أنا هرجّعك طنطا ماشي.' },
  ] : [
    { speaker: OFFICER, text: 'إنت كويس؟ ده رقص ولا تشنّج؟', expression: 'shocked' },
    { speaker: 'Slavio', text: 'رقص!! استنى أعيدهولك!!' },
    { speaker: OFFICER, text: 'لا لا خلاص. اركب. اركب بسرعة.' },
  ];
}

export function slArrive(greeted: number, total: number): Script {
  return [
    { speaker: DRIVER, text: 'القاهرة. انزل. انزل الله يرضى عليك.' },
    { speaker: 'Slavio', text: `وصلت!!! سلّمت على ${greeted} من ${total} في السكة!`, expression: 'happy' },
    { speaker: DRIVER, text: 'وأنا هقعد أسبوع أعتذر للناس.' },
    { speaker: '', text: 'روح على القهوة واستنى الشلة بليل.' },
  ];
}

export const SL_GREETS = ['يا حاااج!!! إزيك!!!', 'سلااام عليكووو!!!', 'منوّر يا كبير!!!', 'أنا من طنطا!!!', 'خلي بالك من نفسك!!!'];
