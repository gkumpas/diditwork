# Spanish review sheet

Status: reviewed by a fluent speaker, 2026-12-23. Any Spanish added or changed after that date needs a fresh check before it ships.

Generated from `src/i18n/en.json` and `src/i18n/es.json` by `node tools/spanish_review.mjs`. Do not edit by hand.

| English | Spanish | Key |
| --- | --- | --- |
| Did It Work? | ¿Funcionó? | `app.title` |
| Find out if a change you made really helped your sales. Free, and your data stays on your computer. | Descubra si un cambio que hizo realmente ayudó a sus ventas. Es gratis, y sus datos se quedan en su computadora. | `app.tagline` |
| Your sales file never leaves this computer. | Su archivo de ventas nunca sale de esta computadora. | `app.privacy` |
| English | English | `lang.en` |
| Español | Español | `lang.es` |
| Language | Idioma | `lang.switch` |
| Did it work? | ¿Funcionó? | `tab.answer` |
| Business health | Salud del negocio | `tab.health` |
| 1. Bring your sales | 1. Traiga sus ventas | `step.data` |
| 2. Describe the change | 2. Describa el cambio | `step.change` |
| 3. The answer | 3. La respuesta | `step.answer` |
| Next | Siguiente | `btn.next` |
| Back | Atrás | `btn.back` |
| Did it work? | ¿Funcionó? | `btn.check` |
| Start over | Empezar de nuevo | `btn.startOver` |
| Try it with a sample bakery | Pruébelo con una panadería de ejemplo | `btn.trySample` |
| Choose a file | Elegir un archivo | `btn.chooseFile` |
| Show the math | Mostrar las cuentas | `btn.showMath` |
| Hide the math | Ocultar las cuentas | `btn.hideMath` |
| Add another event | Agregar otro evento | `btn.addEvent` |
| Remove | Quitar | `btn.remove` |
| Looks right | Está bien | `btn.confirm` |
| Drop a CSV or Excel file here, or choose one. | Suelte aquí un archivo CSV o Excel, o elija uno. | `data.drop` |
| Which column has the dates? | ¿Qué columna tiene las fechas? | `data.dateColumn` |
| Which column has the sales? | ¿Qué columna tiene las ventas? | `data.salesColumn` |
| We found {days} days, {first} to {last}. | Encontramos {days} días, del {first} al {last}. | `data.found` |
| {n} days with no sales (treated as closed). | {n} días sin ventas (los tomamos como cerrados). | `data.closedDays` |
| No sales from {start} to {end}. We treat this as a gap, not as ordinary closed days. | No hay ventas del {start} al {end}. Lo tomamos como una pausa larga, no como días normales de cierre. | `data.gap` |
| {n} days had a total below zero after refunds ({dates}). We left them out of the analysis. | {n} días tuvieron un total menor que cero después de los reembolsos ({dates}). Los dejamos fuera del análisis. | `data.negativeDays` |
| Your daily sales | Sus ventas diarias | `data.chartTitle` |
| We could not read that file. Please check that it is a CSV or Excel file with a date column and a sales column. | No pudimos leer ese archivo. Revise que sea un archivo CSV o Excel con una columna de fechas y una de ventas. | `data.readError` |
| We could not find dates in that column. Dates should look like 3/8/2025. | No encontramos fechas en esa columna. Las fechas deben verse como 3/8/2025. | `data.noDates` |
| We read dates as month/day/year. | Leemos las fechas como mes/día/año. | `data.dateOrder` |
| What did you change? | ¿Qué cambió? | `form.what` |
| For example: 20% off weekend promo. This is only used as a title. | Por ejemplo: promoción de 20% de descuento en fin de semana. Solo se usa como título. | `form.whatHint` |
| Started on | Empezó el | `form.started` |
| Ended on | Terminó el | `form.ended` |
| Still going | Sigue en marcha | `form.stillGoing` |
| Which days did it apply to? | ¿En qué días se aplicó? | `form.days` |
| Did this change which days you are open? | ¿Este cambio modificó los días en que usted abre? | `form.openDays` |
| For example, you started opening on Mondays. | Por ejemplo, empezó a abrir los lunes. | `form.openDaysHint` |
| Yes | Sí | `form.yes` |
| No | No | `form.no` |
| Anything else unusual in this period? | ¿Algo más fuera de lo normal en este período? | `form.otherEvents` |
| A road closure, a festival, a power cut. We set these aside so they do not get credited to your change. | Una calle cerrada, un festival, un apagón. Los separamos para que no se le atribuyan a su cambio. | `form.otherEventsHint` |
| What happened? | ¿Qué pasó? | `form.eventName` |
| From | Desde | `form.eventStart` |
| To | Hasta | `form.eventEnd` |
| Sun | Dom | `weekday.0` |
| Mon | Lun | `weekday.1` |
| Tue | Mar | `weekday.2` |
| Wed | Mié | `weekday.3` |
| Thu | Jue | `weekday.4` |
| Fri | Vie | `weekday.5` |
| Sat | Sáb | `weekday.6` |
| Did my {change} work? | ¿Funcionó mi cambio: {change}? | `answer.title` |
| Did my {change} ({start} to {end}) work? | ¿Funcionó mi cambio: {change} (del {start} al {end})? | `answer.titleDates` |
| Short answer | Respuesta corta | `answer.short` |
| The raw numbers say {pct}. | Los números sin ajustar dicen {pct}. | `answer.rawSays` |
| Why the raw number misleads | Por qué el número sin ajustar engaña | `answer.whyRawMisleads` |
| How sure is this? | ¿Qué tan seguro es esto? | `answer.howSure` |
| What would make this clearer | Qué lo aclararía | `answer.whatClearer` |
| Same dates a year earlier, with no change: {pct}. | Las mismas fechas un año antes, sin ningún cambio: {pct}. | `answer.lastYear` |
| Other things we could not name: {pp} points. | Otras cosas que no pudimos identificar: {pp} puntos. | `answer.other` |
| We cannot answer this one yet | Todavía no podemos responder esta pregunta | `answer.refusedTitle` |
| If the days after the change ended count as comparison days: {pct}. | Si los días después de que terminó el cambio cuentan como días de comparación: {pct}. | `answer.withPostEnd` |
| Without the unusual days we flagged: {pct}. | Sin los días fuera de lo común que marcamos: {pct}. | `answer.withoutOutliers` |
| Probably a little. About {pct}. | Probablemente un poco. Cerca de {pct}. | `headline.probablyUp` |
| Yes. About {pct}. | Sí. Cerca de {pct}. | `headline.yesUp` |
| No. It lowered sales by about {pct}. | No. Redujo las ventas en cerca de {pct}. | `headline.noDown` |
| Probably lowered sales a little, by about {pct}. | Probablemente redujo un poco las ventas, en cerca de {pct}. | `headline.probablyDown` |
| Little or no effect. Likely between {lo} and {hi}. | Poco o ningún efecto. Probablemente entre {lo} y {hi}. | `headline.littleOrNone` |
| This data can't tell whether it worked. Anywhere from {lo} to {hi}. | Estos datos no permiten saber si funcionó. Cualquier cosa entre {lo} y {hi}. | `headline.cantTell` |
| (likely between {lo} and {hi}) | (probablemente entre {lo} y {hi}) | `headline.range` |
| Fairly sure | Bastante seguro | `label.fairlySure` |
| Moderately sure | Medianamente seguro | `label.moderately` |
| Can't tell | No se puede saber | `label.cantTell` |
| Changes this size show up by chance in about 1 of {k} random windows like yours (out of {n} we tried). | Cambios de este tamaño aparecen por casualidad en cerca de 1 de cada {k} períodos al azar como el suyo (de {n} que probamos). | `chance.line` |
| None of {n} random windows like yours showed a change this size. | Ninguno de {n} períodos al azar como el suyo mostró un cambio de este tamaño. | `chance.none` |
| Your data is too short for us to run the chance check. | Sus datos son muy cortos para hacer la comprobación de casualidad. | `chance.tooShort` |
| The change ran on certain weekdays, and some weekdays always sell more or less than others. | El cambio se aplicó en ciertos días de la semana, y algunos días siempre venden más o menos que otros. | `piece.weekday` |
| This time of year is usually different from the weeks before it. | Esta época del año suele ser distinta de las semanas anteriores. | `piece.season` |
| Your sales were already rising or falling before the change. | Sus ventas ya venían subiendo o bajando antes del cambio. | `piece.trend` |
| Other events you listed, and holidays, moved sales too. | Otros eventos que usted anotó, y los días festivos, también movieron las ventas. | `piece.events` |
| Try it again on alternating days or weeks for about 6 weeks, so days with the change and days without it can be compared side by side. | Vuelva a probarlo en días o semanas alternas durante unas 6 semanas, para comparar lado a lado los días con el cambio y los días sin él. | `suggestion.alternate` |
| Keep collecting sales until you have a full year or more, so we can tell the change apart from the season. | Siga juntando datos de ventas hasta tener un año completo o más, para poder separar el cambio de la temporada. | `suggestion.moreData` |
| Run the change a little longer, or run it again later, to confirm the result. | Mantenga el cambio un poco más de tiempo, o repítalo más adelante, para confirmar el resultado. | `suggestion.longer` |
| There is a long stretch with no sales from {start} to {end}. We treated it as a gap in your data. | Hay un período largo sin ventas del {start} al {end}. Lo tratamos como una pausa en sus datos. | `warning.gap` |
| You have less than a year of data, so we cannot fully separate the change from the time of year. About {monthsMore} more months would help. | Tiene menos de un año de datos, así que no podemos separar del todo el cambio de la época del año. Unos {monthsMore} meses más ayudarían. | `warning.seasonalCaveat` |
| The change ran during the holiday shopping season and you have less than a year of data, so we lowered how sure we are. About {monthsMore} more months would help. | El cambio ocurrió en la temporada de compras navideñas y tiene menos de un año de datos, así que bajamos qué tan seguros estamos. Unos {monthsMore} meses más ayudarían. | `warning.seasonalCap` |
| In the 4 weeks before the change, sales were about {pctBelow} compared with usual. Part of any rise may just be sales coming back to normal. | En las 4 semanas antes del cambio, las ventas estaban cerca de {pctBelow} en comparación con lo normal. Parte de cualquier aumento puede ser solo que las ventas volvieron a lo normal. | `warning.bounce` |
| "{event}" took up more than half of the time of your change, so the two are hard to tell apart. | "{event}" ocupó más de la mitad del tiempo de su cambio, así que es difícil separar uno del otro. | `warning.overlap` |
| {n} days had sales far from normal ({dates}). | {n} días tuvieron ventas muy fuera de lo normal ({dates}). | `warning.outliers` |
| Leaving those days out changes the short answer. | Si dejamos esos días fuera, cambia la respuesta corta. | `warning.outliersChange` |
| Leaving those days out does not change the short answer. | Si dejamos esos días fuera, la respuesta corta no cambia. | `warning.outliersSame` |
| We need at least {need} open days before the change, and your file has {have}. | Necesitamos al menos {need} días abiertos antes del cambio, y su archivo tiene {have}. | `refusal.tooFewBefore` |
| We need at least {need} open days while the change was running, and your file has {have}. | Necesitamos al menos {need} días abiertos mientras el cambio estuvo en marcha, y su archivo tiene {have}. | `refusal.tooFewDuring` |
| We need at least {need} full weeks on each side of the change, and your file has {have}. | Necesitamos al menos {need} semanas completas a cada lado del cambio, y su archivo tiene {have}. | `refusal.tooFewWeeks` |
| The change starts after your sales data ends, so there is nothing to compare. Check the start date. | El cambio empieza después de que terminan sus datos de ventas, así que no hay nada que comparar. Revise la fecha de inicio. | `refusal.changeOutsideData` |
| The end date is before the start date. Please check both dates. | La fecha de fin es anterior a la de inicio. Revise las dos fechas. | `refusal.endBeforeStart` |
| None of the days you ticked fall inside the dates of the change, or the shop was closed on all of them. Please check the days and dates. | Ninguno de los días que marcó cae dentro de las fechas del cambio, o el negocio estuvo cerrado en todos. Revise los días y las fechas. | `refusal.noTreatedDays` |
| Your change happened at exactly the same time as another event you listed (or your data is too short for that many events), so the two cannot be told apart. Try removing an event you do not need, or try the change again at a different time. | Su cambio ocurrió exactamente al mismo tiempo que otro evento que usted anotó (o sus datos son muy cortos para tantos eventos), así que no se pueden separar. Quite algún evento que no haga falta, o pruebe el cambio otra vez en otro momento. | `refusal.cannotSeparate` |
| Sorry, we could not run the analysis on this file. Please check that the date column and the sales column are the right ones, then try again. | Lo sentimos, no pudimos hacer el análisis con este archivo. Revise que las columnas de fechas y de ventas sean las correctas e intente de nuevo. | `error.analysisFailed` |
| Something went wrong. Please try again. | Algo salió mal. Intente de nuevo. | `error.generic` |
| The math | Las cuentas | `math.title` |
| Estimated effect | Efecto estimado | `math.effect` |
| We show a 90% range because it reads as "likely between". Use it as an aid for deciding, not as a promise. | Mostramos un rango de 90% porque se lee como "probablemente entre". Úselo como ayuda para decidir, no como una promesa. | `math.range90` |
| Standard error | Error estándar | `math.se` |
| the larger of the ordinary standard error and the Newey-West standard error (lag {lag}, small-sample corrected); this one was larger: ordinary | el mayor entre el error estándar ordinario y el error estándar de Newey-West (rezago {lag}, con corrección de muestra pequeña); este fue mayor: ordinario | `math.seKind.classical` |
| the larger of the ordinary standard error and the Newey-West standard error (lag {lag}, small-sample corrected); this one was larger: Newey-West | el mayor entre el error estándar ordinario y el error estándar de Newey-West (rezago {lag}, con corrección de muestra pequeña); este fue mayor: Newey-West | `math.seKind.hac` |
| Degrees of freedom | Grados de libertad | `math.df` |
| Random windows tried | Períodos al azar probados | `math.windows` |
| Share as large as yours | Proporción igual o mayor que la suya | `math.share` |
| Days used | Días usados | `math.rows` |
| Business health check | Revisión de la salud del negocio | `health.title` |
| Your typical week | Su semana típica | `health.typicalWeek` |
| The shaded band is the usual range. A week outside it is unusual. | La franja sombreada es el rango normal. Una semana fuera de ella es inusual. | `health.typicalWeekHint` |
| Are you growing, or is it the season? | ¿Está creciendo, o es la temporada? | `health.growth` |
| {month}: {pct} compared with the same month a year earlier. | {month}: {pct} comparado con el mismo mes de un año antes. | `health.growthLine` |
| We need more than a year of data to compare the same time of year. | Necesitamos más de un año de datos para comparar la misma época del año. | `health.growthNeedMore` |
| Your slow season | Su temporada baja | `health.slowSeason` |
| Sales run slow in {months}, about {weeks} weeks a year. Those months run about {depth} below an average month. | Las ventas bajan en {months}, unas {weeks} semanas al año. Esos meses están cerca de {depth} por debajo de un mes promedio. | `health.slowSeasonLine` |
| Cash cushion | Reserva de efectivo | `health.cushion` |
| Monthly fixed costs | Gastos fijos al mes | `health.fixedCosts` |
| Cash on hand | Efectivo disponible | `health.cashOnHand` |
| Your cash covers about {weeks} weeks of the slow season. | Su efectivo cubre unas {weeks} semanas de la temporada baja. | `health.cushionLine` |
| Optional. These numbers stay in your browser and are not saved. | Opcional. Estos números se quedan en su navegador y no se guardan. | `health.cushionHint` |
| Sample bakery | Panadería de ejemplo | `sample.name` |
| 20%-off weekend promo | Promoción de 20% de descuento en fin de semana | `sample.promoLabel` |
| The sample bakery is made up. We filled in its weekend promo for you, so you can see how the tool works. | La panadería de ejemplo es inventada. Llenamos su promoción de fin de semana por usted, para que vea cómo funciona la herramienta. | `sample.note` |
| New Year's Day | Año Nuevo | `holiday.newYear` |
| Martin Luther King Jr. Day | Día de Martin Luther King Jr. | `holiday.mlk` |
| Presidents' Day | Día de los Presidentes | `holiday.presidents` |
| Memorial Day | Día de los Caídos | `holiday.memorial` |
| Juneteenth | Juneteenth | `holiday.juneteenth` |
| Fourth of July | Cuatro de Julio | `holiday.july4` |
| Labor Day | Día del Trabajo | `holiday.labor` |
| Columbus Day | Día de Cristóbal Colón | `holiday.columbus` |
| Veterans Day | Día de los Veteranos | `holiday.veterans` |
| Thanksgiving | Día de Acción de Gracias | `holiday.thanksgiving` |
| Christmas | Navidad | `holiday.christmas` |
| Black Friday | Viernes Negro | `holiday.blackFriday` |
| Christmas Eve | Nochebuena | `holiday.christmasEve` |
| Valentine's Day | Día de San Valentín | `holiday.valentines` |
| Mother's Day | Día de las Madres | `holiday.mothersDay` |
| Other things we could not name | Otras cosas que no pudimos identificar | `piece.other` |
| Please write a few words about what you changed. | Escriba unas palabras sobre lo que cambió. | `form.errorLabel` |
| Please enter the date the change started. | Escriba la fecha en que empezó el cambio. | `form.errorStart` |
| Please enter the date the change ended, or tick "Still going". | Escriba la fecha en que terminó el cambio, o marque "Sigue en marcha". | `form.errorEnd` |
| Please tick at least one day. | Marque al menos un día. | `form.errorDays` |
| Please give each event a name, a start date and an end date, with the end on or after the start. | Cada evento necesita un nombre, una fecha de inicio y una de fin, y la de fin no puede ser antes que la de inicio. | `form.errorEvent` |
| Daily sales from {first} to {last}, between {min} and {max} a day. | Ventas diarias del {first} al {last}, entre {min} y {max} al día. | `chart.summary` |
| The shaded band marks the change, {start} to {end}. | La franja sombreada marca el cambio, del {start} al {end}. | `chart.band` |
| 90% range | Rango de 90% | `math.range` |
| {lo} to {hi} | {lo} a {hi} | `math.rangeValue` |
| Working it out... | Calculando... | `answer.working` |
| Changes this size are common in random windows like yours (we tried {n}). | Cambios de este tamaño son comunes en períodos al azar como el suyo (probamos {n}). | `chance.common` |
| No month has enough open days in both years to compare. | Ningún mes tiene suficientes días abiertos en ambos años para comparar. | `health.growthNoMonths` |
| No months stand out as slow in your data. | Ningún mes destaca como bajo en sus datos. | `health.slowSeasonNone` |
| We need at least 13 months of data to find your slow season. | Necesitamos al menos 13 meses de datos para encontrar su temporada baja. | `health.slowNeedMore` |
| Compared with a year earlier | Comparado con un año antes | `health.deepenedTitle` |
| {month}: {pct}. | {month}: {pct}. | `health.deepenedLine` |
| Your slow-season sales cover your fixed costs. Your cash is a cushion for surprises. | Sus ventas de la temporada baja cubren sus gastos fijos. Su efectivo es un colchón para imprevistos. | `health.cushionCovered` |
| Your cash covers about {weeks} weeks of fixed costs. This ignores sales. | Su efectivo cubre unas {weeks} semanas de gastos fijos. Esto no toma en cuenta las ventas. | `health.cushionFixedOnly` |
| Without a full year of data we cannot find your slow season, so this uses your typical recent week of sales, {sales}. | Sin un año completo de datos no podemos encontrar su temporada baja, así que esto usa su semana reciente típica de ventas, {sales}. | `health.cushionFallback` |
| Gross margin (percent, optional) | Margen bruto (porcentaje, opcional) | `health.grossMargin` |
| Please enter cash on hand as a number above zero, like 5000. | Escriba el efectivo disponible como un número mayor que cero, por ejemplo 5000. | `health.errorCash` |
| Please enter monthly fixed costs as a number above zero, like 4333. | Escriba los gastos fijos al mes como un número mayor que cero, por ejemplo 4333. | `health.errorFixed` |
| Please enter a gross margin above 0 and up to 100, like 25. | Escriba un margen bruto mayor que 0 y hasta 100, por ejemplo 25. | `health.errorMargin` |
| closed | cerrado | `health.closed` |
| Typical sales by weekday: {list}. | Ventas típicas por día de la semana: {list}. | `health.weekSummary` |
| {day} {median}, usual range {lo} to {hi} | {day} {median}, rango usual {lo} a {hi} | `health.weekDay` |
| {day} closed | {day} cerrado | `health.weekClosed` |
| Usual range | Rango usual | `health.weekBand` |
| Sections | Secciones | `health.tabs` |
| Your cash covers about 1 week of the slow season. | Su efectivo cubre cerca de 1 semana de la temporada baja. | `health.cushionLineOne` |
| Your cash covers less than a week of the slow season. | Su efectivo cubre menos de una semana de la temporada baja. | `health.cushionLineLess` |
| Your cash covers about 1 week of fixed costs. This ignores sales. | Su efectivo cubre cerca de 1 semana de gastos fijos. Esto no toma en cuenta las ventas. | `health.cushionFixedOnlyOne` |
| Your cash covers less than a week of fixed costs. This ignores sales. | Su efectivo cubre menos de una semana de gastos fijos. Esto no toma en cuenta las ventas. | `health.cushionFixedOnlyLess` |
| We did not find a clear slow season, so this uses your typical recent week of sales, {sales}. | No encontramos una temporada baja clara, así que esto usa su semana reciente típica de ventas, {sales}. | `health.cushionNoSlow` |
| and {n} more | y {n} más | `data.moreDates` |
| The chance check is not run for changes to which days you are open. | La comprobación de casualidad no se hace para cambios en los días que usted abre. | `chance.weekly` |
| Weeks used | Semanas usadas | `math.weeks` |
| How to use it | Cómo se usa | `nav.guide` |
| New here? Read the step-by-step guide | ¿Es nuevo? Lea la guía paso a paso | `data.newHere` |
| How to use Did It Work? | Cómo usar ¿Funcionó? | `guide.title` |
| It takes about five minutes. You need a file of your daily sales, or one of our practice files further down this page. | Toma unos cinco minutos. Necesita un archivo con sus ventas diarias, o uno de nuestros archivos de práctica, más abajo en esta página. | `guide.intro` |
| Step by step | Paso a paso | `guide.stepsTitle` |
| Get your sales file | Consiga su archivo de ventas | `guide.step1.title` |
| Most point-of-sale systems, such as Square, Shopify, Clover and Toast, can export your sales as a CSV or Excel file. Look for Reports or Export, and choose the longest date range you can. A spreadsheet you keep yourself works too, as long as it has one column of dates and one column of sales. | La mayoría de los sistemas de punto de venta, como Square, Shopify, Clover y Toast, pueden exportar sus ventas como archivo CSV o Excel. Busque Informes o Exportar, y elija el periodo más largo que pueda. También sirve una hoja de cálculo que usted lleve, siempre que tenga una columna de fechas y una columna de ventas. | `guide.step1.body` |
| A year or more of sales gives the clearest answers, because it lets us tell your change apart from the time of year. | Un año o más de ventas da las respuestas más claras, porque nos deja separar su cambio de la época del año. | `guide.step1.tip` |
| Load it | Cárguelo | `guide.step2.title` |
| Drop the file on the box, or press "Choose a file". We find the date and sales columns on our own. If we picked the wrong ones, change them in the two menus. Then look at the chart: it should look like your shop's year. | Suelte el archivo en el recuadro, o pulse "Elegir un archivo". Encontramos solos las columnas de fecha y de ventas. Si elegimos mal, cámbielas en los dos menús. Luego mire la gráfica: debe parecerse al año de su negocio. | `guide.step2.body` |
| Describe the change | Describa el cambio | `guide.step3.title` |
| Write a few words about what you changed, the day it started, and the day it ended, or tick "Still going". Tick the days of the week it applied to. If something else unusual happened in that time, like road works or a festival, add it as another event so it is not credited to your change. | Escriba unas palabras sobre lo que cambió, el día en que empezó y el día en que terminó, o marque "Sigue en marcha". Marque los días de la semana en que se aplicó. Si pasó algo más fuera de lo normal en ese tiempo, como obras en la calle o una feria, agréguelo como otro evento para que no se le atribuya a su cambio. | `guide.step3.body` |
| Read the answer | Lea la respuesta | `guide.step4.title` |
| The short answer comes first, with how sure we are: Fairly sure, Moderately sure, or Can't tell. When we can't tell, we leave the number out, because any single number would look more certain than it is. | Primero viene la respuesta corta, con qué tan seguros estamos: Bastante seguro, Medianamente seguro o No se puede saber. Cuando no se puede saber, no mostramos el número, porque cualquier número parecería más seguro de lo que es. | `guide.step4.body` |
| Below it you see what the raw before-and-after numbers say, and why they mislead: weekdays, the season and your own growth all move sales, and we take those out. | Debajo verá lo que dicen los números sin ajustar de antes y después, y por qué engañan: los días de la semana, la temporada y su propio crecimiento mueven las ventas, y nosotros los descontamos. | `guide.step4.tip` |
| Check your business health | Revise la salud de su negocio | `guide.step5.title` |
| Open the "Business health" tab to see your typical week, whether you are growing compared with a year earlier, your slow season, and how long your cash would last through it. Numbers you type there are not saved. | Abra la pestaña "Salud del negocio" para ver su semana típica, si está creciendo comparado con un año antes, su temporada baja y cuánto le duraría su efectivo durante ella. Los números que escriba ahí no se guardan. | `guide.step5.body` |
| Practice with made-up shops | Practique con negocios inventados | `guide.practiceTitle` |
| Each one is a pretend shop with a change hidden inside. We know the true effect, so you can check the tool's answer against it. | Cada uno es un negocio inventado con un cambio escondido. Sabemos el efecto real, así que puede comparar la respuesta de la herramienta con él. | `guide.practiceIntro` |
| CSV file | Archivo CSV | `guide.kindCsv` |
| Excel file | Archivo Excel | `guide.kindExcel` |
| Download {file} | Descargar {file} | `guide.download` |
| What we fill in for you | Lo que llenamos por usted | `guide.enter` |
| What you should see | Qué debería ver | `guide.expect` |
| What did you change: {what} | Qué cambió: {what} | `guide.what` |
| Started on: {date} | Empezó el: {date} | `guide.started` |
| Ended on: {date} | Terminó el: {date} | `guide.ended` |
| Tick "Still going" | Marque "Sigue en marcha" | `guide.stillGoing` |
| Days: {days} | Días: {days} | `guide.days` |
| all of them | todos | `guide.allDays` |
| Another event: {event}, {start} to {end} | Otro evento: {event}, del {start} al {end} | `guide.alsoAdd` |
| The true effect we hid in the file: {pct}. | El efecto real que escondimos en el archivo: {pct}. | `guide.truth` |
| Practice files and your own files are read inside your browser. Nothing is uploaded. | Los archivos de práctica y los suyos se leen dentro de su navegador. No se sube nada. | `guide.privacy` |
| Go to the app | Ir a la aplicación | `guide.start` |
| Taquería El Sol | Taquería El Sol | `guide.practice.taqueria.name` |
| Two years of daily sales, exported from a taco shop's register. In June 2025 it started a happy hour on Tuesdays, Wednesdays and Thursdays. | Dos años de ventas diarias, exportadas de la caja de una taquería. En junio de 2025 empezó una hora feliz los martes, miércoles y jueves. | `guide.practice.taqueria.story` |
| Happy hour | Hora feliz | `guide.practice.taqueria.what` |
| Yes, about +13%, and fairly sure. The raw numbers say only about +8%, because happy hour runs on slower weekdays. | Sí, alrededor de +13 %, y bastante seguros. Los números sin ajustar dicen solo +8 %, porque la hora feliz cae en días más flojos de la semana. | `guide.practice.taqueria.expect` |
| Bloom Street Flowers | Bloom Street Flowers | `guide.practice.flowers.name` |
| An item-by-item export: one row for every bouquet, stem and card sold. On April 1, 2025 the shop raised its prices 8%, and customers bought a little less. | Una exportación artículo por artículo: una fila por cada ramo, flor y tarjeta vendidos. El 1 de abril de 2025 la florería subió sus precios 8 %, y los clientes compraron un poco menos. | `guide.practice.flowers.story` |
| Raised prices 8% | Subimos precios 8 % | `guide.practice.flowers.what` |
| Little or no effect. The raw numbers say about +6%, but that is spring and the shop's growth, not the new prices. | Poco o ningún efecto. Los números sin ajustar dicen alrededor de +6 %, pero eso es la primavera y el crecimiento del negocio, no los precios nuevos. | `guide.practice.flowers.expect` |
| Panadería La Espiga | Panadería La Espiga | `guide.practice.panaderia.name` |
| A spreadsheet the owner keeps by hand, in Spanish. From September 8 to October 19, 2025, road works blocked the street. A neighborhood fair on September 12 to 14 brought extra customers. | Una hoja de cálculo que la dueña lleva a mano, en español. Del 8 de septiembre al 19 de octubre de 2025 hubo obras que cerraron la calle. Una feria del barrio del 12 al 14 de septiembre trajo clientes de más. | `guide.practice.panaderia.story` |
| Road works | Obras en la calle | `guide.practice.panaderia.what` |
| Neighborhood fair | Feria del barrio | `guide.practice.panaderia.event` |
| No: sales fell by about 16%, and fairly sure. | No: las ventas bajaron alrededor de 16 %, y bastante seguros. | `guide.practice.panaderia.expect` |
| Rolling Bites food truck | Camión de comida Rolling Bites | `guide.practice.foodtruck.name` |
| Only five months of sales, June to October 2025. A new menu started on September 15. | Solo cinco meses de ventas, de junio a octubre de 2025. Un menú nuevo empezó el 15 de septiembre. | `guide.practice.foodtruck.story` |
| New menu | Menú nuevo | `guide.practice.foodtruck.what` |
| Can't tell, with no number. With this little data, and sales that swing a lot from day to day, an honest answer is "we don't know yet". The answer also says what would make it clearer. | No se puede saber, y sin número. Con tan pocos datos, y ventas que cambian mucho de un día a otro, la respuesta honesta es "todavía no sabemos". La respuesta también dice qué lo aclararía. | `guide.practice.foodtruck.expect` |
| Your progress | Su avance | `progress.label` |
| Your sales | Sus ventas | `progress.data` |
| The change | El cambio | `progress.change` |
| The answer | La respuesta | `progress.answer` |
| Load a file of your daily sales. Want to see how it works first? Open a made-up shop below in one click. | Cargue un archivo de sus ventas diarias. ¿Quiere ver primero cómo funciona? Abra abajo un negocio inventado con un clic. | `data.intro` |
| Any CSV or Excel file with one column of dates and one column of sales works, including exports from Square, Shopify, Clover and Toast. | Sirve cualquier archivo CSV o Excel con una columna de fechas y una de ventas, incluidas las exportaciones de Square, Shopify, Clover y Toast. | `data.whatFile` |
| Made-up shops to try: | Negocios inventados para probar: | `data.tryShops` |
| Try a different made-up shop | Probar otro negocio inventado | `data.tryAnother` |
| Opening {shop}... | Abriendo {shop}... | `data.opening` |
| {shop} is a made-up shop. We loaded its file and filled in its change for you, so you can see how the tool works. | {shop} es un negocio inventado. Cargamos su archivo y llenamos su cambio por usted, para que vea cómo funciona la herramienta. | `data.practiceNote` |
| We picked these columns on our own. If either is wrong, choose the right one. | Elegimos estas columnas solos. Si alguna está mal, elija la correcta. | `data.columnsHint` |
| Each point is one day. Check that this looks like your shop: busy and slow times where you expect them. | Cada punto es un día. Compruebe que se parece a su negocio: épocas fuertes y flojas donde las espera. | `data.chartHint` |
| Looks right. Next: describe the change | Está bien. Siguiente: describa el cambio | `data.next` |
| Next: see what we filled in | Siguiente: vea lo que llenamos | `data.nextDemo` |
| Ran a 20%-off weekend promo | Hizo una promoción de 20 % de descuento los fines de semana | `sample.short` |
| Started a weekday happy hour | Empezó una hora feliz entre semana | `guide.practice.taqueria.short` |
| Raised prices 8% | Subió precios 8 % | `guide.practice.flowers.short` |
| Road works blocked the street (Spanish Excel file) | Obras cerraron la calle (archivo Excel en español) | `guide.practice.panaderia.short` |
| New menu, only 5 months of sales | Menú nuevo, solo 5 meses de ventas | `guide.practice.foodtruck.short` |
| Tell us what you changed and when. We only use this to know which days to compare. | Díganos qué cambió y cuándo. Solo lo usamos para saber qué días comparar. | `form.intro` |
| We filled this in for {shop}. Look it over, then press "Did it work?" at the bottom. | Llenamos esto por {shop}. Revíselo y luego pulse "¿Funcionó?" abajo. | `form.demoFilled` |
| The start is the first day customers saw the change. If it is still running, tick "Still going". | El inicio es el primer día en que los clientes vieron el cambio. Si sigue, marque "Sigue en marcha". | `form.datesHint` |
| Untick the days the change did not run. For a Tuesday-only special, tick only Tuesday. | Desmarque los días en que no hubo cambio. Para una oferta solo de martes, marque solo el martes. | `form.daysHint` |
| We compare days with the change against similar days without it, after taking out weekdays, the time of year and your growth. It takes a few seconds. | Comparamos los días con el cambio contra días parecidos sin él, después de descontar el día de la semana, la época del año y su crecimiento. Toma unos segundos. | `form.submitHint` |
| In plain words: your change very likely raised sales. This is about sales, not profit, so weigh it against what the change costs you. | En pocas palabras: su cambio muy probablemente subió las ventas. Esto mide ventas, no ganancias, así que compárelo con lo que le cuesta el cambio. | `meaning.yesUp` |
| In plain words: it probably helped, but by a small or uncertain amount. Worth keeping if it costs little; check again in a few months. | En pocas palabras: probablemente ayudó, pero poco o con duda. Vale la pena mantenerlo si cuesta poco; revise otra vez en unos meses. | `meaning.probablyUp` |
| In plain words: we are fairly confident the change did not move sales much in either direction. If it costs you money or effort, you may not need it. | En pocas palabras: estamos bastante seguros de que el cambio no movió mucho las ventas en ninguna dirección. Si le cuesta dinero o esfuerzo, quizás no lo necesite. | `meaning.littleOrNone` |
| In plain words: there is not enough information yet to say. This is not a "no". Below is what would make the answer clearer. | En pocas palabras: todavía no hay suficiente información para decirlo. Esto no es un "no". Abajo dice qué aclararía la respuesta. | `meaning.cantTell` |
| In plain words: your change very likely lowered sales. If it is still running, think about whether it is worth it. | En pocas palabras: su cambio muy probablemente bajó las ventas. Si sigue vigente, piense si vale la pena. | `meaning.noDown` |
| In plain words: it may have lowered sales a little, but we are not sure. Keep an eye on it. | En pocas palabras: quizás bajó un poco las ventas, pero no estamos seguros. Vigílelo. | `meaning.probablyDown` |
| You can change the dates or days above and press "Did it work?" again. | Puede cambiar las fechas o los días arriba y pulsar "¿Funcionó?" otra vez. | `answer.refusedHelp` |
| Answer key for {shop} | Respuesta correcta para {shop} | `reveal.title` |
| The true effect we hid in this made-up data: {pct}. | El efecto real que escondimos en estos datos inventados: {pct}. | `reveal.truth` |
| Our answer: {pct}, likely between {lo} and {hi}. | Nuestra respuesta: {pct}, probablemente entre {lo} y {hi}. | `reveal.ours` |
| Our range: {lo} to {hi}, with no single number shown. | Nuestro rango: de {lo} a {hi}, sin mostrar un solo número. | `reveal.oursRange` |
| The true effect is inside our range, so the answer got it right. | El efecto real está dentro de nuestro rango, así que la respuesta acertó. | `reveal.inside` |
| The true effect is outside our range. A 90% range misses about 1 time in 10, so this can happen. | El efecto real está fuera de nuestro rango. Un rango del 90 % falla más o menos 1 vez de cada 10, así que puede pasar. | `reveal.outside` |
| There was a real effect, but this little data cannot show it. Saying "can't tell" is the honest answer; a tool that printed a number here would be guessing. | Había un efecto real, pero tan pocos datos no lo pueden mostrar. Decir "no se puede saber" es la respuesta honesta; una herramienta que mostrara un número aquí estaría adivinando. | `reveal.cantTell` |
| Help me read this answer | Ayúdeme a leer esta respuesta | `help.title` |
| Fairly sure, Moderately sure, Can't tell | Bastante seguro, Medianamente seguro, No se puede saber | `help.labels.term` |
| How much to trust the answer. "Fairly sure" means both of our checks agree. "Can't tell" means the data cannot separate your change from ordinary ups and downs, so we do not give a single number. | Cuánto confiar en la respuesta. "Bastante seguro" quiere decir que nuestras dos comprobaciones coinciden. "No se puede saber" quiere decir que los datos no pueden separar su cambio de las subidas y bajadas normales, así que no damos un solo número. | `help.labels.body` |
| Likely between | Probablemente entre | `help.range.term` |
| The range the real effect most likely falls in. If you could rerun the same change many times, the true effect would land inside this range about 9 times out of 10. | El rango donde lo más probable es que esté el efecto real. Si pudiera repetir el mismo cambio muchas veces, el efecto real caería dentro de este rango unas 9 veces de cada 10. | `help.range.body` |
| The raw numbers | Los números sin ajustar | `help.raw.term` |
| A plain before-and-after comparison. It is often wrong, because weekdays, the time of year and your growth move sales too. Our answer takes those out. | Una comparación simple de antes y después. Muchas veces se equivoca, porque el día de la semana, la época del año y su crecimiento también mueven las ventas. Nuestra respuesta los descuenta. | `help.raw.body` |
| The chance check | La prueba del azar | `help.chance.term` |
| We pretend your change happened at many other times when nothing changed, and see how often sales moved this much anyway. If that happens a lot, a real effect is hard to tell apart from luck. | Hacemos como si su cambio hubiera pasado en muchos otros momentos en que no cambió nada, y vemos qué tan seguido las ventas se movieron así de todos modos. Si pasa mucho, es difícil separar un efecto real de la suerte. | `help.chance.body` |
| What this is not | Lo que esto no es | `help.notAdvice.term` |
| It measures sales, not profit, and it cannot see things you did not tell it about. Use it as one input to your decision, not as the decision. | Mide ventas, no ganancias, y no puede ver cosas que usted no le contó. Úselo como un dato más para decidir, no como la decisión. | `help.notAdvice.body` |
| Copy the answer | Copiar la respuesta | `btn.copyAnswer` |
| Copied. You can paste it into a message or your notes. | Copiado. Puede pegarlo en un mensaje o en sus notas. | `copy.done` |
| Copying is blocked here. Select this text and copy it: | Aquí no se puede copiar automáticamente. Seleccione este texto y cópielo: | `copy.manual` |
| From Did It Work?, using {days} open days of sales from {first} to {last}. The change started {start}. | De ¿Funcionó?, con {days} días abiertos de ventas, del {first} al {last}. El cambio empezó el {start}. | `copy.footer` |
| Questions it can answer | Preguntas que puede responder | `guide.questionsTitle` |
| Did my happy hour, promo or new menu bring in more sales? | ¿Mi hora feliz, promoción o menú nuevo trajo más ventas? | `guide.question1` |
| Did raising my prices cost me sales? | ¿Subir mis precios me costó ventas? | `guide.question2` |
| How much did the road works or the closure next door hurt? | ¿Cuánto me afectaron las obras o el cierre del local de al lado? | `guide.question3` |
| It works best with at least a few months of daily sales before the change and a few weeks after it. | Funciona mejor con al menos unos meses de ventas diarias antes del cambio y unas semanas después. | `guide.notFor` |
| Open this shop in the app | Abrir este negocio en la aplicación | `guide.openShop` |
| Opening it loads the file and fills in the change for you. Or download the file and load it yourself, the way you would load your own. | Al abrirlo se carga el archivo y se llena el cambio por usted. O descargue el archivo y cárguelo usted, como cargaría el suyo. | `guide.openHint` |
