// Builds the classroom kit in docs/classroom/: instructor guide, student worksheet and answer key,
// in English and Spanish, as Word files. App wording comes from src/i18n/*.json and the numbers
// from docs/classroom/numbers.json, which tests/practice/classroom.test.ts checks against the app.
// Needs the docx package, which the app does not use. Install it in any folder, then:
// DOCX_DIR=<that folder> node tools/classroom_docs.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

// The docx package is not one of the app's dependencies: DOCX_DIR names a folder whose node_modules has it.
const docxEntry = process.env.DOCX_DIR ? pathToFileURL(join(process.env.DOCX_DIR, 'node_modules', 'docx', 'dist', 'index.mjs')).href : 'docx';
const {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, LevelFormat, Packer, PageNumber,
  Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType,
} = await import(docxEntry);

const root = new URL('..', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const COPY = { en: read('src/i18n/en.json'), es: read('src/i18n/es.json') };
const N = read('docs/classroom/numbers.json');
const SHOPS = ['taqueria', 'flowers', 'panaderia', 'foodtruck'];
const SITE = 'diditwork.gkumpas.com';

// The app's own formatting: whole percent, real minus sign, a no-break space before % in Spanish.
const pct = (lang, x) => {
  const r = Math.round(x);
  return `${r > 0 ? '+' : r < 0 ? '\u2212' : ''}${Math.abs(r)}${lang === 'es' ? '\u00a0' : ''}%`;
};
const abs = (lang, x) => `${Math.abs(Math.round(x))}${lang === 'es' ? '\u00a0' : ''}%`;
const tr = (lang, key, params = {}) => COPY[lang][key].replace(/\{(\w+)\}/g, (_, k) => params[k]);

/** What the answer card shows for a shop: its headline sentence and its "how sure" label. */
function shown(lang, id) {
  const s = N[id];
  const [mid, lo, hi] = s.est;
  const key = s.headline;
  const p = key === 'noDown' ? abs(lang, mid) : pct(lang, mid);
  let headline = tr(lang, `headline.${key}`, { pct: p, lo: pct(lang, lo), hi: pct(lang, hi) });
  if (key === 'yesUp' || key === 'noDown') headline += ' ' + tr(lang, 'headline.range', { lo: pct(lang, lo), hi: pct(lang, hi) });
  return { headline, label: tr(lang, `label.${s.label}`), lo: pct(lang, lo), hi: pct(lang, hi), raw: pct(lang, s.raw), truth: pct(lang, s.truth) };
}

// ---------- text ----------
const T = {
  en: {
    files: { guide: 'instructor-guide', sheet: 'student-worksheet', key: 'answer-key' },
    kit: 'Did It Work? Classroom activity',
    guideTitle: 'Instructor guide',
    sheetTitle: 'Student worksheet',
    keyTitle: 'Answer key',
    keyNote: 'For the instructor. The numbers are what the tool showed on 2026-12-23; a test in the app\u2019s code fails if they change.',
    footer: `Did It Work? Classroom activity \u00b7 ${SITE}`,
    overview: [
      `In this activity, students judge whether four made-up small businesses\u2019 changes worked, first from a plain before-and-after comparison and then with the free tool at ${SITE}. Each made-up shop has a true effect hidden in its sales, and the tool reveals it after the answer, so students can check both their own guess and the tool.`,
      'Time: 50 to 75 minutes. Students need a phone or a laptop, in pairs is fine. There are no accounts, and nothing students do is uploaded.',
    ],
    goalsTitle: 'Learning goals',
    goals: [
      'Explain why a plain before-and-after comparison can mislead: which weekdays a change covers, the time of year, the business\u2019s own growth, and one-off events.',
      'Read an estimate with a 90% range, and say what the range means for a decision.',
      'Treat \u201ccan\u2019t tell\u201d as a valid answer, and say what data would settle the question.',
      'Plan how long a test must run to detect an effect of a given size.',
    ],
    planTitle: 'Plan for the session',
    steps: [
      ['Set up (5 minutes)', `Students open ${SITE}. In step 1 they will see \u201c${COPY.en['data.tryShops'].replace(/:$/, '')}\u201d. The worksheet uses the four shops after the sample bakery. The bakery can serve as a demonstration.`],
      ['Predict (10 minutes)', 'Students read each shop\u2019s story and the plain before-and-after change on the worksheet, and write whether they think the true effect is bigger, about the same, smaller, of the opposite sign, or impossible to know yet. Ask them to write one reason for each guess.'],
      ['Run the tool (15 to 20 minutes)', `For each shop, students click the shop, look over the change the tool filled in, press \u201c${COPY.en['btn.check']}\u201d, and record the answer, the range and the \u201chow sure\u201d label. At the bottom of each answer, \u201c${tr('en', 'reveal.title', { shop: '\u2026' })}\u201d shows the true effect.`],
      ['Discuss (15 to 20 minutes)', 'Go shop by shop with the questions below. Ask which guesses were right, and what the plain comparison missed.'],
      ['Plan a test (5 to 10 minutes)', `With the taquer\u00eda open, students open \u201c${COPY.en['plan.title']}\u201d and press \u201c${COPY.en['plan.go']}\u201d. They compare how long it takes to catch a +5% boost every day against Monday, Wednesday and Friday only.`],
    ],
    discussTitle: 'What each shop teaches',
    discuss: {
      taqueria: 'Happy hour runs on Tuesdays to Thursdays, which are slower days, and the months after the start differ from the months before. The plain comparison mixes those in, so it understates the gain. Ask: why would a promotion on slow days look smaller in a monthly total?',
      flowers: 'The shop raised prices 8% on April 1. Spring and the shop\u2019s growth push sales up anyway, so the plain comparison credits the price rise with a gain it did not cause. The tool\u2019s range is narrow and close to zero, and its \u201chow sure\u201d label is \u201cCan\u2019t tell\u201d because a change this small is common in the shop\u2019s own past. Ask: what should the owner conclude, and what would they have concluded from the sales report alone?',
      panaderia: 'Road works blocked the street for six weeks, and a neighborhood fair inside that period brought extra customers. The tool sets the fair aside and allows for the season, and the loss turns out larger than the plain comparison shows. Ask: why does it matter to tell the tool about the fair?',
      foodtruck: 'Only five months of sales, and they swing a lot from day to day. The range runs from a loss to a large gain, so the honest answer is that this data cannot tell. The true effect is inside the range. Ask: what would make the answer clearer, and what is the risk of acting on a number here?',
    },
    furtherTitle: 'Going further (upper-division courses)',
    further: [
      `\u201c${COPY.en['btn.showMath']}\u201d under each answer shows the model: log daily sales on weekday, season and trend terms, holiday and event indicators, and an indicator for the change, with Newey-West standard errors. Compare it with a two-period before-and-after and with difference-in-differences.`,
      'The \u201chow sure\u201d label comes from a placebo check: the same change is moved to earlier start dates, when nothing happened, and the tool counts how often a jump this large appears. Connect this to randomization inference and to event-study pre-trends.',
      'The planning panel is a simulated power analysis on the business\u2019s own data. Discuss minimum detectable effects and why spreading a change across some weekdays and not others trades speed for protection against shocks that hit every day.',
      'The made-up shops were generated from a known model, so the tool is checked where its assumptions hold. Ask what real data could break them: a change that builds slowly, customers shifting purchases between days, or another change at the same time that nobody recorded.',
    ],
    sheetIntro: [`Name: ______________________________   Partner: ______________________________`, `Open ${SITE} on a phone or laptop. Do part A before you open any shop.`],
    partA: 'Part A. Predict',
    partAIntro: 'Read each shop\u2019s story and its plain before-and-after change. Circle your guess about the true effect, and give one reason.',
    choices: 'bigger \u00b7 about the same \u00b7 smaller \u00b7 opposite sign \u00b7 can\u2019t know yet',
    partB: 'Part B. Run the tool',
    partBIntro: `Click the shop in step 1, look over the change, and press \u201c${COPY.en['btn.check']}\u201d. Record what the answer says. The true effect is at the bottom of the answer.`,
    partC: 'Part C. Think it through',
    questions: [
      'Pick one shop where the plain comparison misled. What else changed at the same time as the owner\u2019s change?',
      'Bloom Street Flowers: the plain comparison says the price rise came with higher sales. In one or two sentences, explain why the owner should not credit the price rise.',
      'Rolling Bites food truck: why is \u201ccan\u2019t tell\u201d a better answer than a number here? What would make the answer clearer?',
      `Planning: open the taquer\u00eda, then \u201c${COPY.en['plan.title']}\u201d. How many weeks to catch a +5% boost if the change runs every day? On Monday, Wednesday and Friday only? Why do they differ?`,
      'Think of a change a business you know made (a sale, new hours, a new product). What would you need to compare to know whether it worked?',
    ],
    rows: { story: 'Story', raw: 'Plain before-and-after change', guess: 'Your guess (circle)', reason: 'One reason', says: 'The tool says', range: '90% range', sure: 'How sure', truth: 'True effect (bottom of the answer)', inside: 'Was the truth inside the range?' },
    keyAnswersTitle: 'Model answers for part C',
    keyAnswers: [
      'Any of: the taquer\u00eda\u2019s happy hour runs on slow weekdays and the season changed; the flower shop\u2019s change fell in spring while the shop was growing; the panader\u00eda\u2019s fair lifted sales during the road works.',
      'Spring and the shop\u2019s growth raise sales whether or not prices change. After allowing for them, the effect is close to zero (range about {FL} to {FH}), and the true effect is 0%. The plain comparison credits the price rise with the season.',
      'Five months of sales that swing a lot leave a range from about {TL} to {TH}, which covers a loss, nothing and a large gain. Any single number would be a guess. Running the menu longer, or having a full year of sales before the change, would narrow it.',
      null, // filled from the plan numbers
      'Open answer. Look for: the same days of the week, the same time of year, a stretch without the change, and a note of anything else that happened.',
    ],
    planAnswer: (every, alt) => `About ${every} weeks every day and about ${alt} weeks on Monday, Wednesday and Friday only. Running it every day puts the change on more days, so the same boost shows sooner; running it on some days takes longer but keeps days with and without the change side by side.`,
    weeks: (w) => (w === null ? 'more than 12' : String(w)),
    yes: 'Yes', no: 'No',
  },
  es: {
    files: { guide: 'guia-del-instructor', sheet: 'hoja-de-trabajo', key: 'clave-de-respuestas' },
    kit: '\u00bfFuncion\u00f3? Actividad para la clase',
    guideTitle: 'Gu\u00eda del instructor',
    sheetTitle: 'Hoja de trabajo',
    keyTitle: 'Clave de respuestas',
    keyNote: 'Para el instructor. Las cifras son las que mostr\u00f3 la herramienta el 23 de diciembre de 2026; una prueba en el c\u00f3digo de la aplicaci\u00f3n falla si cambian.',
    footer: `\u00bfFuncion\u00f3? Actividad para la clase \u00b7 ${SITE}`,
    overview: [
      `En esta actividad, los estudiantes juzgan si funcionaron los cambios de cuatro negocios inventados, primero con una simple comparaci\u00f3n de antes y despu\u00e9s y luego con la herramienta gratuita de ${SITE}. Cada negocio inventado tiene un efecto real escondido en sus ventas, y la herramienta lo muestra despu\u00e9s de la respuesta, as\u00ed que los estudiantes pueden revisar su propia predicci\u00f3n y tambi\u00e9n la herramienta.`,
      'Tiempo: de 50 a 75 minutos. Cada estudiante necesita un tel\u00e9fono o una computadora port\u00e1til; en parejas est\u00e1 bien. No se necesitan cuentas y nada de lo que hagan se sube a internet.',
    ],
    goalsTitle: 'Objetivos de aprendizaje',
    goals: [
      'Explicar por qu\u00e9 una simple comparaci\u00f3n de antes y despu\u00e9s puede enga\u00f1ar: qu\u00e9 d\u00edas de la semana cubre el cambio, la \u00e9poca del a\u00f1o, el crecimiento del propio negocio y los eventos aislados.',
      'Leer una estimaci\u00f3n con un rango del 90\u00a0% y decir qu\u00e9 significa ese rango para una decisi\u00f3n.',
      'Tratar \u201cno se puede saber\u201d como una respuesta v\u00e1lida y decir qu\u00e9 datos resolver\u00edan la pregunta.',
      'Planear cu\u00e1nto tiempo debe durar una prueba para detectar un efecto de cierto tama\u00f1o.',
    ],
    planTitle: 'Plan de la sesi\u00f3n',
    steps: [
      ['Preparaci\u00f3n (5 minutos)', `Los estudiantes abren ${SITE}. En el paso 1 ver\u00e1n \u201c${COPY.es['data.tryShops'].replace(/:$/, '')}\u201d. La hoja de trabajo usa los cuatro negocios que aparecen despu\u00e9s de la panader\u00eda de ejemplo, que puede servir como demostraci\u00f3n. Pueden cambiar el idioma a espa\u00f1ol arriba de la p\u00e1gina.`],
      ['Predecir (10 minutos)', 'Los estudiantes leen la historia de cada negocio y el cambio simple de antes y despu\u00e9s en la hoja de trabajo, y escriben si creen que el efecto real es mayor, m\u00e1s o menos igual, menor, de signo contrario o imposible de saber todav\u00eda. P\u00eddales una raz\u00f3n para cada predicci\u00f3n.'],
      ['Usar la herramienta (de 15 a 20 minutos)', `Para cada negocio, los estudiantes hacen clic en el negocio, revisan el cambio que la herramienta llen\u00f3, presionan \u201c${COPY.es['btn.check']}\u201d y anotan la respuesta, el rango y la etiqueta de qu\u00e9 tan seguro es. Al final de cada respuesta, \u201c${tr('es', 'reveal.title', { shop: '\u2026' })}\u201d muestra el efecto real.`],
      ['Conversar (de 15 a 20 minutos)', 'Revisen negocio por negocio con las preguntas de abajo. Pregunte qu\u00e9 predicciones acertaron y qu\u00e9 se le escap\u00f3 a la comparaci\u00f3n simple.'],
      ['Planear una prueba (de 5 a 10 minutos)', `Con la taquer\u00eda abierta, los estudiantes abren \u201c${COPY.es['plan.title']}\u201d y presionan \u201c${COPY.es['plan.go']}\u201d. Comparan cu\u00e1nto tarda en detectarse un aumento de +5\u00a0% si el cambio se hace todos los d\u00edas, frente a solo lunes, mi\u00e9rcoles y viernes.`],
    ],
    discussTitle: 'Qu\u00e9 ense\u00f1a cada negocio',
    discuss: {
      taqueria: 'La hora feliz es de martes a jueves, que son d\u00edas m\u00e1s flojos, y los meses despu\u00e9s del inicio no son como los de antes. La comparaci\u00f3n simple mezcla todo eso y por eso subestima la ganancia. Pregunte: \u00bfpor qu\u00e9 una promoci\u00f3n en d\u00edas flojos se ve m\u00e1s peque\u00f1a en el total del mes?',
      flowers: 'La florer\u00eda subi\u00f3 sus precios un 8\u00a0% el 1 de abril. La primavera y el crecimiento del negocio suben las ventas de todos modos, as\u00ed que la comparaci\u00f3n simple le atribuye al aumento de precios una ganancia que no caus\u00f3. El rango de la herramienta es estrecho y cercano a cero, y su etiqueta es \u201cNo se puede saber\u201d porque un cambio tan peque\u00f1o es com\u00fan en el pasado del propio negocio. Pregunte: \u00bfqu\u00e9 deber\u00eda concluir la due\u00f1a, y qu\u00e9 habr\u00eda concluido solo con el informe de ventas?',
      panaderia: 'Unas obras bloquearon la calle durante seis semanas, y una feria del barrio dentro de ese periodo trajo clientes extra. La herramienta deja aparte la feria y toma en cuenta la temporada, y la p\u00e9rdida resulta mayor de lo que muestra la comparaci\u00f3n simple. Pregunte: \u00bfpor qu\u00e9 importa avisarle a la herramienta de la feria?',
      foodtruck: 'Solo cinco meses de ventas, y var\u00edan mucho de un d\u00eda a otro. El rango va de una p\u00e9rdida a una ganancia grande, as\u00ed que la respuesta honesta es que estos datos no permiten saberlo. El efecto real est\u00e1 dentro del rango. Pregunte: \u00bfqu\u00e9 har\u00eda m\u00e1s clara la respuesta, y qu\u00e9 riesgo hay en actuar con un n\u00famero aqu\u00ed?',
    },
    furtherTitle: 'Para ir m\u00e1s lejos (cursos avanzados)',
    further: [
      `\u201c${COPY.es['btn.showMath']}\u201d, debajo de cada respuesta, muestra el modelo: el logaritmo de las ventas diarias con t\u00e9rminos de d\u00eda de la semana, temporada y tendencia, indicadores de feriados y eventos, y un indicador del cambio, con errores est\u00e1ndar de Newey-West. Comp\u00e1relo con un antes y despu\u00e9s de dos periodos y con diferencias en diferencias.`,
      'La etiqueta de qu\u00e9 tan seguro es viene de una prueba placebo: el mismo cambio se mueve a fechas anteriores, cuando no pas\u00f3 nada, y la herramienta cuenta qu\u00e9 tan seguido aparece un salto as\u00ed de grande. Rel\u00e1cionelo con la inferencia por aleatorizaci\u00f3n y con las tendencias previas de un estudio de eventos.',
      'El panel para planear es un an\u00e1lisis de potencia simulado con los propios datos del negocio. Hablen del efecto m\u00ednimo detectable y de por qu\u00e9 repartir un cambio entre algunos d\u00edas de la semana cambia rapidez por protecci\u00f3n contra choques que afectan todos los d\u00edas.',
      'Los negocios inventados se generaron con un modelo conocido, as\u00ed que la herramienta se prueba donde se cumplen sus supuestos. Pregunte qu\u00e9 datos reales podr\u00edan romperlos: un cambio que crece poco a poco, clientes que mueven sus compras de un d\u00eda a otro, u otro cambio al mismo tiempo que nadie anot\u00f3.',
    ],
    sheetIntro: ['Nombre: ___________________________   Compa\u00f1ero/a: ___________________________', `Abra ${SITE} en un tel\u00e9fono o una computadora. Haga la parte A antes de abrir cualquier negocio.`],
    partA: 'Parte A. Predecir',
    partAIntro: 'Lea la historia de cada negocio y su cambio simple de antes y despu\u00e9s. Encierre en un c\u00edrculo su predicci\u00f3n sobre el efecto real y d\u00e9 una raz\u00f3n.',
    choices: 'mayor \u00b7 m\u00e1s o menos igual \u00b7 menor \u00b7 signo contrario \u00b7 no se puede saber todav\u00eda',
    partB: 'Parte B. Usar la herramienta',
    partBIntro: `Haga clic en el negocio en el paso 1, revise el cambio y presione \u201c${COPY.es['btn.check']}\u201d. Anote lo que dice la respuesta. El efecto real aparece al final de la respuesta.`,
    partC: 'Parte C. Pensarlo bien',
    questions: [
      'Elija un negocio donde la comparaci\u00f3n simple enga\u00f1\u00f3. \u00bfQu\u00e9 otra cosa cambi\u00f3 al mismo tiempo que el cambio del due\u00f1o?',
      'Bloom Street Flowers: la comparaci\u00f3n simple dice que el aumento de precios vino con m\u00e1s ventas. En una o dos oraciones, explique por qu\u00e9 la due\u00f1a no deber\u00eda atribu\u00edrselo al aumento de precios.',
      'Rolling Bites food truck: \u00bfpor qu\u00e9 \u201cno se puede saber\u201d es mejor respuesta que un n\u00famero aqu\u00ed? \u00bfQu\u00e9 har\u00eda m\u00e1s clara la respuesta?',
      `Planear: abra la taquer\u00eda y luego \u201c${COPY.es['plan.title']}\u201d. \u00bfCu\u00e1ntas semanas se necesitan para detectar un aumento de +5\u00a0% si el cambio se hace todos los d\u00edas? \u00bfY solo lunes, mi\u00e9rcoles y viernes? \u00bfPor qu\u00e9 son distintas?`,
      'Piense en un cambio que hizo un negocio que usted conoce (una oferta, otro horario, un producto nuevo). \u00bfQu\u00e9 tendr\u00eda que comparar para saber si funcion\u00f3?',
    ],
    rows: { story: 'Historia', raw: 'Cambio simple de antes y despu\u00e9s', guess: 'Su predicci\u00f3n (encierre una)', reason: 'Una raz\u00f3n', says: 'La herramienta dice', range: 'Rango del 90\u00a0%', sure: 'Qu\u00e9 tan seguro', truth: 'Efecto real (al final de la respuesta)', inside: '\u00bfEl efecto real qued\u00f3 dentro del rango?' },
    keyAnswersTitle: 'Respuestas modelo para la parte C',
    keyAnswers: [
      'Cualquiera de estas: la hora feliz de la taquer\u00eda es en d\u00edas flojos y cambi\u00f3 la temporada; el cambio de la florer\u00eda cay\u00f3 en primavera mientras el negocio crec\u00eda; la feria de la panader\u00eda subi\u00f3 las ventas durante las obras.',
      'La primavera y el crecimiento del negocio suben las ventas, cambien o no los precios. Tom\u00e1ndolos en cuenta, el efecto es cercano a cero (rango de {FL} a {FH}, aproximadamente), y el efecto real es 0\u00a0%. La comparaci\u00f3n simple le atribuye la temporada al aumento de precios.',
      'Cinco meses de ventas que var\u00edan mucho dejan un rango de {TL} a {TH}, aproximadamente, que incluye una p\u00e9rdida, nada y una ganancia grande. Cualquier n\u00famero ser\u00eda adivinar. Mantener el men\u00fa m\u00e1s tiempo, o tener un a\u00f1o completo de ventas antes del cambio, lo har\u00eda m\u00e1s estrecho.',
      null,
      'Respuesta abierta. Busque: los mismos d\u00edas de la semana, la misma \u00e9poca del a\u00f1o, un periodo sin el cambio y una nota de cualquier otra cosa que haya pasado.',
    ],
    planAnswer: (every, alt) => `Unas ${every} semanas todos los d\u00edas y unas ${alt} semanas solo lunes, mi\u00e9rcoles y viernes. Hacerlo todos los d\u00edas pone el cambio en m\u00e1s d\u00edas, as\u00ed que el mismo aumento se nota antes; hacerlo solo algunos d\u00edas tarda m\u00e1s, pero deja lado a lado los d\u00edas con y sin el cambio.`,
    weeks: (w) => (w === null ? 'm\u00e1s de 12' : String(w)),
    yes: 'S\u00ed', no: 'No',
  },
};

// ---------- layout ----------
const FONT = 'Arial';
const W = 9360; // 6.5 in of text width on US Letter with 1 in margins
const LINE = { style: BorderStyle.SINGLE, size: 4, color: '9AA5B1' };
const BORDERS = { top: LINE, bottom: LINE, left: LINE, right: LINE };

const p = (text, opts = {}) => new Paragraph({ spacing: { after: 120 }, ...opts, children: [new TextRun({ text, ...(opts.run ?? {}) })] });
const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)] });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
const bullet = (text) => new Paragraph({ numbering: { reference: 'bullets', level: 0 }, keepLines: true, spacing: { after: 80 }, children: [new TextRun(text)] });
const numbered = (text, ref = 'numbers') => new Paragraph({ numbering: { reference: ref, level: 0 }, spacing: { after: 120 }, children: [new TextRun(text)] });
const boldLead = (lead, text) => new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: lead + '. ', bold: true }), new TextRun(text)] });

function cell(text, width, { bold = false, shade = false, keep = false, pad = 80 } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: BORDERS,
    shading: shade ? { type: ShadingType.CLEAR, fill: 'E8F3F1', color: 'auto' } : undefined,
    margins: { top: pad, bottom: pad, left: 120, right: 120 },
    children: [new Paragraph({ keepNext: keep, keepLines: true, children: [new TextRun({ text, bold })] })],
  });
}

/** A two-column table: field names on the left, answers (or blanks to fill) on the right. */
function fieldTable(rows, tall = [], pad = 80) {
  const a = 3000, b = W - a;
  return new Table({
    width: { size: W, type: WidthType.DXA },
    columnWidths: [a, b],
    rows: rows.map(([k, v], i) => new TableRow({
      height: tall.includes(i) ? { value: 700, rule: 'atLeast' } : undefined,
      cantSplit: true,
      children: [cell(k, a, { bold: true, shade: true, keep: i < rows.length - 1, pad }), cell(v, b, { keep: i < rows.length - 1, pad })],
    })),
  });
}

function doc(lang, title, children) {
  const t = T[lang];
  return new Document({
    creator: 'Did It Work?',
    title: `${t.kit}: ${title}`,
    styles: {
      default: { document: { run: { font: FONT, size: 22 } } },
      paragraphStyles: [
        { id: 'Title', name: 'Title', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 36, bold: true, color: '0D7A6E' }, paragraph: { spacing: { before: 0, after: 60 }, keepNext: true } },
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 28, bold: true, color: '0D7A6E' }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 1 } },
      ],
    },
    numbering: {
      config: [
        { reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
        { reference: 'numbers', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 360 } } } }] },
        { reference: 'answers', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 360 } } } }] },
      ],
    },
    sections: [{
      properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: t.footer + '   ', size: 18, color: '6E6E73' }), new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '6E6E73' })] })] }),
      },
      children: [
        new Paragraph({ style: 'Title', children: [new TextRun(t.kit)] }),
        p(title, { run: { size: 28, color: '424245' }, spacing: { after: 240 } }),
        ...children,
      ],
    }],
  });
}

const name = (lang, id) => COPY[lang][`guide.practice.${id}.name`];
const story = (lang, id) => COPY[lang][`guide.practice.${id}.story`];

function guide(lang) {
  const t = T[lang];
  const out = [...t.overview.map((x) => p(x)), h1(t.goalsTitle), ...t.goals.map(bullet), h1(t.planTitle)];
  t.steps.forEach(([lead, text]) => out.push(boldLead(lead, text)));
  out.push(h1(t.discussTitle));
  for (const id of SHOPS) {
    const s = shown(lang, id);
    out.push(h2(name(lang, id)), p(t.discuss[id]), p(`${t.rows.raw}: ${s.raw}. ${t.rows.says}: ${s.headline} ${t.rows.sure}: ${s.label}. ${t.rows.truth.replace(/ \(.*\)$/, '')}: ${s.truth}.`, { run: { color: '424245' } }));
  }
  out.push(h1(t.furtherTitle), ...t.further.map(bullet));
  return doc(lang, t.guideTitle, out);
}

function worksheet(lang) {
  const t = T[lang];
  const r = t.rows;
  const out = [...t.sheetIntro.map((x) => p(x)), h1(t.partA), p(t.partAIntro)];
  for (const id of SHOPS) {
    out.push(h2(name(lang, id)), fieldTable([[r.story, story(lang, id)], [r.raw, shown(lang, id).raw], [r.guess, t.choices], [r.reason, '']], [3]));
  }
  out.push(h1(t.partB), p(t.partBIntro, { keepNext: true }));
  for (const id of SHOPS) out.push(h2(name(lang, id)), fieldTable([[r.says, ''], [r.range, ''], [r.sure, ''], [r.truth, ''], [r.inside, `${t.yes}  /  ${t.no}`]], [0]));
  out.push(new Paragraph({ pageBreakBefore: true, heading: HeadingLevel.HEADING_1, children: [new TextRun(t.partC)] }));
  t.questions.forEach((q) => {
    out.push(new Paragraph({ numbering: { reference: 'numbers', level: 0 }, keepNext: true, spacing: { after: 120 }, children: [new TextRun(q)] }));
    for (let i = 0; i < 3; i++) out.push(new Paragraph({ keepNext: i < 2, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'C7CDD4', space: 1 } }, spacing: { after: 280 }, children: [] }));
  });
  return doc(lang, t.sheetTitle, out);
}

function key(lang) {
  const t = T[lang];
  const r = t.rows;
  const out = [p(t.keyNote, { run: { italics: true, color: '424245' } })];
  for (const id of SHOPS) {
    const s = shown(lang, id);
    out.push(h2(name(lang, id)), fieldTable([[r.raw, s.raw], [r.says, s.headline], [r.range, `${s.lo} \u2026 ${s.hi}`], [r.sure, s.label], [r.truth, s.truth], [r.inside, t.yes]], [], 40));
  }
  const plan = N.taqueria.plan.rows;
  const wk = (pattern) => t.weeks(plan.find((x) => x.pattern === pattern && x.sizePct === 5).weeks);
  out.push(h1(t.keyAnswersTitle));
  const fl = shown(lang, 'flowers'), tk = shown(lang, 'foodtruck');
  const fill = (a) => a.replace('{FL}', fl.lo).replace('{FH}', fl.hi).replace('{TL}', tk.lo).replace('{TH}', tk.hi);
  t.keyAnswers.forEach((a) => out.push(numbered(a === null ? t.planAnswer(wk('every'), wk('alternate')) : fill(a), 'answers')));
  return doc(lang, t.keyTitle, out);
}

for (const lang of ['en', 'es']) {
  const dir = new URL(`docs/classroom/${lang}/`, root);
  mkdirSync(dir, { recursive: true });
  for (const [kind, make] of [['guide', guide], ['sheet', worksheet], ['key', key]]) {
    const file = new URL(`${T[lang].files[kind]}.docx`, dir);
    writeFileSync(file, await Packer.toBuffer(make(lang)));
    console.log('wrote', file.pathname.split('/docs/')[1]);
  }
}
