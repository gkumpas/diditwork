# Spanish review sheet

Status: reviewed by a fluent speaker, 2026-12-23. 87 lines were added and 4 reworded since then; they are marked new or changed below and need a fresh check before they ship.

Generated from `src/i18n/en.json`, `src/i18n/es.json` and `docs/spanish-reviewed.json` by `node tools/spanish_review.mjs`. Do not edit by hand.

| Reviewed | English | Spanish | Key |
| --- | --- | --- | --- |
| yes | Did It Work? | ¿Funcionó? | `app.title` |
| changed | Find out if a change you made really helped your sales. Free, and your data stays on your phone or computer. | Descubra si un cambio que hizo realmente ayudó a sus ventas. Es gratis, y sus datos se quedan en su teléfono o computadora. | `app.tagline` |
| changed | Your sales file never leaves your phone or computer. | Su archivo de ventas nunca sale de su teléfono o computadora. | `app.privacy` |
| yes | English | English | `lang.en` |
| yes | Español | Español | `lang.es` |
| yes | Language | Idioma | `lang.switch` |
| yes | Did it work? | ¿Funcionó? | `tab.answer` |
| yes | Business health | Salud del negocio | `tab.health` |
| yes | 1. Bring your sales | 1. Traiga sus ventas | `step.data` |
| yes | 2. Describe the change | 2. Describa el cambio | `step.change` |
| yes | 3. The answer | 3. La respuesta | `step.answer` |
| yes | Next | Siguiente | `btn.next` |
| yes | Back | Atrás | `btn.back` |
| yes | Did it work? | ¿Funcionó? | `btn.check` |
| yes | Start over | Empezar de nuevo | `btn.startOver` |
| yes | Try it with a sample bakery | Pruébelo con una panadería de ejemplo | `btn.trySample` |
| yes | Choose a file | Elegir un archivo | `btn.chooseFile` |
| yes | Show the math | Mostrar las cuentas | `btn.showMath` |
| yes | Hide the math | Ocultar las cuentas | `btn.hideMath` |
| yes | Add another event | Agregar otro evento | `btn.addEvent` |
| yes | Remove | Quitar | `btn.remove` |
| yes | Looks right | Está bien | `btn.confirm` |
| yes | Drop a CSV or Excel file here, or choose one. | Suelte aquí un archivo CSV o Excel, o elija uno. | `data.drop` |
| yes | Which column has the dates? | ¿Qué columna tiene las fechas? | `data.dateColumn` |
| yes | Which column has the sales? | ¿Qué columna tiene las ventas? | `data.salesColumn` |
| yes | We found {days} days, {first} to {last}. | Encontramos {days} días, del {first} al {last}. | `data.found` |
| yes | {n} days with no sales (treated as closed). | {n} días sin ventas (los tomamos como cerrados). | `data.closedDays` |
| yes | No sales from {start} to {end}. We treat this as a gap, not as ordinary closed days. | No hay ventas del {start} al {end}. Lo tomamos como una pausa larga, no como días normales de cierre. | `data.gap` |
| yes | {n} days had a total below zero after refunds ({dates}). We left them out of the analysis. | {n} días tuvieron un total menor que cero después de los reembolsos ({dates}). Los dejamos fuera del análisis. | `data.negativeDays` |
| yes | Your daily sales | Sus ventas diarias | `data.chartTitle` |
| yes | We could not read that file. Please check that it is a CSV or Excel file with a date column and a sales column. | No pudimos leer ese archivo. Revise que sea un archivo CSV o Excel con una columna de fechas y una de ventas. | `data.readError` |
| yes | We could not find dates in that column. Dates should look like 3/8/2025. | No encontramos fechas en esa columna. Las fechas deben verse como 3/8/2025. | `data.noDates` |
| yes | We read dates as month/day/year. | Leemos las fechas como mes/día/año. | `data.dateOrder` |
| yes | What did you change? | ¿Qué cambió? | `form.what` |
| yes | For example: 20% off weekend promo. This is only used as a title. | Por ejemplo: promoción de 20% de descuento en fin de semana. Solo se usa como título. | `form.whatHint` |
| yes | Started on | Empezó el | `form.started` |
| yes | Ended on | Terminó el | `form.ended` |
| yes | Still going | Sigue en marcha | `form.stillGoing` |
| yes | Which days did it apply to? | ¿En qué días se aplicó? | `form.days` |
| yes | Did this change which days you are open? | ¿Este cambio modificó los días en que usted abre? | `form.openDays` |
| yes | For example, you started opening on Mondays. | Por ejemplo, empezó a abrir los lunes. | `form.openDaysHint` |
| yes | Yes | Sí | `form.yes` |
| yes | No | No | `form.no` |
| yes | Anything else unusual in this period? | ¿Algo más fuera de lo normal en este período? | `form.otherEvents` |
| yes | A road closure, a festival, a power cut. We set these aside so they do not get credited to your change. | Una calle cerrada, un festival, un apagón. Los separamos para que no se le atribuyan a su cambio. | `form.otherEventsHint` |
| yes | What happened? | ¿Qué pasó? | `form.eventName` |
| yes | From | Desde | `form.eventStart` |
| yes | To | Hasta | `form.eventEnd` |
| yes | Sun | Dom | `weekday.0` |
| yes | Mon | Lun | `weekday.1` |
| yes | Tue | Mar | `weekday.2` |
| yes | Wed | Mié | `weekday.3` |
| yes | Thu | Jue | `weekday.4` |
| yes | Fri | Vie | `weekday.5` |
| yes | Sat | Sáb | `weekday.6` |
| yes | Did my {change} work? | ¿Funcionó mi cambio: {change}? | `answer.title` |
| yes | Did my {change} ({start} to {end}) work? | ¿Funcionó mi cambio: {change} (del {start} al {end})? | `answer.titleDates` |
| yes | Short answer | Respuesta corta | `answer.short` |
| yes | The raw numbers say {pct}. | Los números sin ajustar dicen {pct}. | `answer.rawSays` |
| yes | Why the raw number misleads | Por qué el número sin ajustar engaña | `answer.whyRawMisleads` |
| yes | How sure is this? | ¿Qué tan seguro es esto? | `answer.howSure` |
| yes | What would make this clearer | Qué lo aclararía | `answer.whatClearer` |
| yes | Same dates a year earlier, with no change: {pct}. | Las mismas fechas un año antes, sin ningún cambio: {pct}. | `answer.lastYear` |
| yes | Other things we could not name: {pp} points. | Otras cosas que no pudimos identificar: {pp} puntos. | `answer.other` |
| yes | We cannot answer this one yet | Todavía no podemos responder esta pregunta | `answer.refusedTitle` |
| yes | If the days after the change ended count as comparison days: {pct}. | Si los días después de que terminó el cambio cuentan como días de comparación: {pct}. | `answer.withPostEnd` |
| yes | Without the unusual days we flagged: {pct}. | Sin los días fuera de lo común que marcamos: {pct}. | `answer.withoutOutliers` |
| yes | Probably a little. About {pct}. | Probablemente un poco. Cerca de {pct}. | `headline.probablyUp` |
| yes | Yes. About {pct}. | Sí. Cerca de {pct}. | `headline.yesUp` |
| yes | No. It lowered sales by about {pct}. | No. Redujo las ventas en cerca de {pct}. | `headline.noDown` |
| yes | Probably lowered sales a little, by about {pct}. | Probablemente redujo un poco las ventas, en cerca de {pct}. | `headline.probablyDown` |
| yes | Little or no effect. Likely between {lo} and {hi}. | Poco o ningún efecto. Probablemente entre {lo} y {hi}. | `headline.littleOrNone` |
| yes | This data can't tell whether it worked. Anywhere from {lo} to {hi}. | Estos datos no permiten saber si funcionó. Cualquier cosa entre {lo} y {hi}. | `headline.cantTell` |
| yes | (likely between {lo} and {hi}) | (probablemente entre {lo} y {hi}) | `headline.range` |
| yes | Fairly sure | Bastante seguro | `label.fairlySure` |
| yes | Moderately sure | Medianamente seguro | `label.moderately` |
| yes | Can't tell | No se puede saber | `label.cantTell` |
| yes | Changes this size show up by chance in about 1 of {k} random windows like yours (out of {n} we tried). | Cambios de este tamaño aparecen por casualidad en cerca de 1 de cada {k} períodos al azar como el suyo (de {n} que probamos). | `chance.line` |
| yes | None of {n} random windows like yours showed a change this size. | Ninguno de {n} períodos al azar como el suyo mostró un cambio de este tamaño. | `chance.none` |
| yes | Your data is too short for us to run the chance check. | Sus datos son muy cortos para hacer la comprobación de casualidad. | `chance.tooShort` |
| yes | The change ran on certain weekdays, and some weekdays always sell more or less than others. | El cambio se aplicó en ciertos días de la semana, y algunos días siempre venden más o menos que otros. | `piece.weekday` |
| yes | This time of year is usually different from the weeks before it. | Esta época del año suele ser distinta de las semanas anteriores. | `piece.season` |
| yes | Your sales were already rising or falling before the change. | Sus ventas ya venían subiendo o bajando antes del cambio. | `piece.trend` |
| yes | Other events you listed, and holidays, moved sales too. | Otros eventos que usted anotó, y los días festivos, también movieron las ventas. | `piece.events` |
| yes | Try it again on alternating days or weeks for about 6 weeks, so days with the change and days without it can be compared side by side. | Vuelva a probarlo en días o semanas alternas durante unas 6 semanas, para comparar lado a lado los días con el cambio y los días sin él. | `suggestion.alternate` |
| yes | Keep collecting sales until you have a full year or more, so we can tell the change apart from the season. | Siga juntando datos de ventas hasta tener un año completo o más, para poder separar el cambio de la temporada. | `suggestion.moreData` |
| yes | Run the change a little longer, or run it again later, to confirm the result. | Mantenga el cambio un poco más de tiempo, o repítalo más adelante, para confirmar el resultado. | `suggestion.longer` |
| yes | There is a long stretch with no sales from {start} to {end}. We treated it as a gap in your data. | Hay un período largo sin ventas del {start} al {end}. Lo tratamos como una pausa en sus datos. | `warning.gap` |
| yes | You have less than a year of data, so we cannot fully separate the change from the time of year. About {monthsMore} more months would help. | Tiene menos de un año de datos, así que no podemos separar del todo el cambio de la época del año. Unos {monthsMore} meses más ayudarían. | `warning.seasonalCaveat` |
| yes | The change ran during the holiday shopping season and you have less than a year of data, so we lowered how sure we are. About {monthsMore} more months would help. | El cambio ocurrió en la temporada de compras navideñas y tiene menos de un año de datos, así que bajamos qué tan seguros estamos. Unos {monthsMore} meses más ayudarían. | `warning.seasonalCap` |
| yes | In the 4 weeks before the change, sales were about {pctBelow} compared with usual. Part of any rise may just be sales coming back to normal. | En las 4 semanas antes del cambio, las ventas estaban cerca de {pctBelow} en comparación con lo normal. Parte de cualquier aumento puede ser solo que las ventas volvieron a lo normal. | `warning.bounce` |
| yes | "{event}" took up more than half of the time of your change, so the two are hard to tell apart. | "{event}" ocupó más de la mitad del tiempo de su cambio, así que es difícil separar uno del otro. | `warning.overlap` |
| yes | {n} days had sales far from normal ({dates}). | {n} días tuvieron ventas muy fuera de lo normal ({dates}). | `warning.outliers` |
| yes | Leaving those days out changes the short answer. | Si dejamos esos días fuera, cambia la respuesta corta. | `warning.outliersChange` |
| yes | Leaving those days out does not change the short answer. | Si dejamos esos días fuera, la respuesta corta no cambia. | `warning.outliersSame` |
| yes | We need at least {need} open days before the change, and your file has {have}. | Necesitamos al menos {need} días abiertos antes del cambio, y su archivo tiene {have}. | `refusal.tooFewBefore` |
| yes | We need at least {need} open days while the change was running, and your file has {have}. | Necesitamos al menos {need} días abiertos mientras el cambio estuvo en marcha, y su archivo tiene {have}. | `refusal.tooFewDuring` |
| yes | We need at least {need} full weeks on each side of the change, and your file has {have}. | Necesitamos al menos {need} semanas completas a cada lado del cambio, y su archivo tiene {have}. | `refusal.tooFewWeeks` |
| yes | The change starts after your sales data ends, so there is nothing to compare. Check the start date. | El cambio empieza después de que terminan sus datos de ventas, así que no hay nada que comparar. Revise la fecha de inicio. | `refusal.changeOutsideData` |
| yes | The end date is before the start date. Please check both dates. | La fecha de fin es anterior a la de inicio. Revise las dos fechas. | `refusal.endBeforeStart` |
| yes | None of the days you ticked fall inside the dates of the change, or the shop was closed on all of them. Please check the days and dates. | Ninguno de los días que marcó cae dentro de las fechas del cambio, o el negocio estuvo cerrado en todos. Revise los días y las fechas. | `refusal.noTreatedDays` |
| yes | Your change happened at exactly the same time as another event you listed (or your data is too short for that many events), so the two cannot be told apart. Try removing an event you do not need, or try the change again at a different time. | Su cambio ocurrió exactamente al mismo tiempo que otro evento que usted anotó (o sus datos son muy cortos para tantos eventos), así que no se pueden separar. Quite algún evento que no haga falta, o pruebe el cambio otra vez en otro momento. | `refusal.cannotSeparate` |
| yes | Sorry, we could not run the analysis on this file. Please check that the date column and the sales column are the right ones, then try again. | Lo sentimos, no pudimos hacer el análisis con este archivo. Revise que las columnas de fechas y de ventas sean las correctas e intente de nuevo. | `error.analysisFailed` |
| yes | Something went wrong. Please try again. | Algo salió mal. Intente de nuevo. | `error.generic` |
| yes | The math | Las cuentas | `math.title` |
| yes | Estimated effect | Efecto estimado | `math.effect` |
| yes | We show a 90% range because it reads as "likely between". Use it as an aid for deciding, not as a promise. | Mostramos un rango de 90% porque se lee como "probablemente entre". Úselo como ayuda para decidir, no como una promesa. | `math.range90` |
| yes | Standard error | Error estándar | `math.se` |
| yes | the larger of the ordinary standard error and the Newey-West standard error (lag {lag}, small-sample corrected); this one was larger: ordinary | el mayor entre el error estándar ordinario y el error estándar de Newey-West (rezago {lag}, con corrección de muestra pequeña); este fue mayor: ordinario | `math.seKind.classical` |
| yes | the larger of the ordinary standard error and the Newey-West standard error (lag {lag}, small-sample corrected); this one was larger: Newey-West | el mayor entre el error estándar ordinario y el error estándar de Newey-West (rezago {lag}, con corrección de muestra pequeña); este fue mayor: Newey-West | `math.seKind.hac` |
| yes | Degrees of freedom | Grados de libertad | `math.df` |
| yes | Random windows tried | Períodos al azar probados | `math.windows` |
| yes | Share as large as yours | Proporción igual o mayor que la suya | `math.share` |
| yes | Days used | Días usados | `math.rows` |
| yes | Business health check | Revisión de la salud del negocio | `health.title` |
| yes | Your typical week | Su semana típica | `health.typicalWeek` |
| yes | The shaded band is the usual range. A week outside it is unusual. | La franja sombreada es el rango normal. Una semana fuera de ella es inusual. | `health.typicalWeekHint` |
| yes | Are you growing, or is it the season? | ¿Está creciendo, o es la temporada? | `health.growth` |
| yes | {month}: {pct} compared with the same month a year earlier. | {month}: {pct} comparado con el mismo mes de un año antes. | `health.growthLine` |
| yes | We need more than a year of data to compare the same time of year. | Necesitamos más de un año de datos para comparar la misma época del año. | `health.growthNeedMore` |
| yes | Your slow season | Su temporada baja | `health.slowSeason` |
| yes | Sales run slow in {months}, about {weeks} weeks a year. Those months run about {depth} below an average month. | Las ventas bajan en {months}, unas {weeks} semanas al año. Esos meses están cerca de {depth} por debajo de un mes promedio. | `health.slowSeasonLine` |
| yes | Cash cushion | Reserva de efectivo | `health.cushion` |
| yes | Monthly fixed costs | Gastos fijos al mes | `health.fixedCosts` |
| yes | Cash on hand | Efectivo disponible | `health.cashOnHand` |
| yes | Your cash covers about {weeks} weeks of the slow season. | Su efectivo cubre unas {weeks} semanas de la temporada baja. | `health.cushionLine` |
| yes | Optional. These numbers stay in your browser and are not saved. | Opcional. Estos números se quedan en su navegador y no se guardan. | `health.cushionHint` |
| yes | Sample bakery | Panadería de ejemplo | `sample.name` |
| yes | 20%-off weekend promo | Promoción de 20% de descuento en fin de semana | `sample.promoLabel` |
| yes | The sample bakery is made up. We filled in its weekend promo for you, so you can see how the tool works. | La panadería de ejemplo es inventada. Llenamos su promoción de fin de semana por usted, para que vea cómo funciona la herramienta. | `sample.note` |
| yes | New Year's Day | Año Nuevo | `holiday.newYear` |
| yes | Martin Luther King Jr. Day | Día de Martin Luther King Jr. | `holiday.mlk` |
| yes | Presidents' Day | Día de los Presidentes | `holiday.presidents` |
| yes | Memorial Day | Día de los Caídos | `holiday.memorial` |
| yes | Juneteenth | Juneteenth | `holiday.juneteenth` |
| yes | Fourth of July | Cuatro de Julio | `holiday.july4` |
| yes | Labor Day | Día del Trabajo | `holiday.labor` |
| yes | Columbus Day | Día de Cristóbal Colón | `holiday.columbus` |
| yes | Veterans Day | Día de los Veteranos | `holiday.veterans` |
| yes | Thanksgiving | Día de Acción de Gracias | `holiday.thanksgiving` |
| yes | Christmas | Navidad | `holiday.christmas` |
| yes | Black Friday | Viernes Negro | `holiday.blackFriday` |
| yes | Christmas Eve | Nochebuena | `holiday.christmasEve` |
| yes | Valentine's Day | Día de San Valentín | `holiday.valentines` |
| yes | Mother's Day | Día de las Madres | `holiday.mothersDay` |
| yes | Other things we could not name | Otras cosas que no pudimos identificar | `piece.other` |
| yes | Please write a few words about what you changed. | Escriba unas palabras sobre lo que cambió. | `form.errorLabel` |
| yes | Please enter the date the change started. | Escriba la fecha en que empezó el cambio. | `form.errorStart` |
| yes | Please enter the date the change ended, or tick "Still going". | Escriba la fecha en que terminó el cambio, o marque "Sigue en marcha". | `form.errorEnd` |
| yes | Please tick at least one day. | Marque al menos un día. | `form.errorDays` |
| yes | Please give each event a name, a start date and an end date, with the end on or after the start. | Cada evento necesita un nombre, una fecha de inicio y una de fin, y la de fin no puede ser antes que la de inicio. | `form.errorEvent` |
| yes | Daily sales from {first} to {last}, between {min} and {max} a day. | Ventas diarias del {first} al {last}, entre {min} y {max} al día. | `chart.summary` |
| yes | The shaded band marks the change, {start} to {end}. | La franja sombreada marca el cambio, del {start} al {end}. | `chart.band` |
| yes | 90% range | Rango de 90% | `math.range` |
| yes | {lo} to {hi} | {lo} a {hi} | `math.rangeValue` |
| yes | Working it out... | Calculando... | `answer.working` |
| yes | Changes this size are common in random windows like yours (we tried {n}). | Cambios de este tamaño son comunes en períodos al azar como el suyo (probamos {n}). | `chance.common` |
| yes | No month has enough open days in both years to compare. | Ningún mes tiene suficientes días abiertos en ambos años para comparar. | `health.growthNoMonths` |
| yes | No months stand out as slow in your data. | Ningún mes destaca como bajo en sus datos. | `health.slowSeasonNone` |
| yes | We need at least 13 months of data to find your slow season. | Necesitamos al menos 13 meses de datos para encontrar su temporada baja. | `health.slowNeedMore` |
| yes | Compared with a year earlier | Comparado con un año antes | `health.deepenedTitle` |
| yes | {month}: {pct}. | {month}: {pct}. | `health.deepenedLine` |
| yes | Your slow-season sales cover your fixed costs. Your cash is a cushion for surprises. | Sus ventas de la temporada baja cubren sus gastos fijos. Su efectivo es un colchón para imprevistos. | `health.cushionCovered` |
| yes | Your cash covers about {weeks} weeks of fixed costs. This ignores sales. | Su efectivo cubre unas {weeks} semanas de gastos fijos. Esto no toma en cuenta las ventas. | `health.cushionFixedOnly` |
| yes | Without a full year of data we cannot find your slow season, so this uses your typical recent week of sales, {sales}. | Sin un año completo de datos no podemos encontrar su temporada baja, así que esto usa su semana reciente típica de ventas, {sales}. | `health.cushionFallback` |
| yes | Gross margin (percent, optional) | Margen bruto (porcentaje, opcional) | `health.grossMargin` |
| yes | Please enter cash on hand as a number above zero, like 5000. | Escriba el efectivo disponible como un número mayor que cero, por ejemplo 5000. | `health.errorCash` |
| yes | Please enter monthly fixed costs as a number above zero, like 4333. | Escriba los gastos fijos al mes como un número mayor que cero, por ejemplo 4333. | `health.errorFixed` |
| yes | Please enter a gross margin above 0 and up to 100, like 25. | Escriba un margen bruto mayor que 0 y hasta 100, por ejemplo 25. | `health.errorMargin` |
| yes | closed | cerrado | `health.closed` |
| yes | Typical sales by weekday: {list}. | Ventas típicas por día de la semana: {list}. | `health.weekSummary` |
| yes | {day} {median}, usual range {lo} to {hi} | {day} {median}, rango usual {lo} a {hi} | `health.weekDay` |
| yes | {day} closed | {day} cerrado | `health.weekClosed` |
| yes | Usual range | Rango usual | `health.weekBand` |
| yes | Sections | Secciones | `health.tabs` |
| yes | Your cash covers about 1 week of the slow season. | Su efectivo cubre cerca de 1 semana de la temporada baja. | `health.cushionLineOne` |
| yes | Your cash covers less than a week of the slow season. | Su efectivo cubre menos de una semana de la temporada baja. | `health.cushionLineLess` |
| yes | Your cash covers about 1 week of fixed costs. This ignores sales. | Su efectivo cubre cerca de 1 semana de gastos fijos. Esto no toma en cuenta las ventas. | `health.cushionFixedOnlyOne` |
| yes | Your cash covers less than a week of fixed costs. This ignores sales. | Su efectivo cubre menos de una semana de gastos fijos. Esto no toma en cuenta las ventas. | `health.cushionFixedOnlyLess` |
| yes | We did not find a clear slow season, so this uses your typical recent week of sales, {sales}. | No encontramos una temporada baja clara, así que esto usa su semana reciente típica de ventas, {sales}. | `health.cushionNoSlow` |
| yes | and {n} more | y {n} más | `data.moreDates` |
| yes | The chance check is not run for changes to which days you are open. | La comprobación de casualidad no se hace para cambios en los días que usted abre. | `chance.weekly` |
| yes | Weeks used | Semanas usadas | `math.weeks` |
| yes | How to use it | Cómo se usa | `nav.guide` |
| yes | New here? Read the step-by-step guide | ¿Es nuevo? Lea la guía paso a paso | `data.newHere` |
| yes | How to use Did It Work? | Cómo usar ¿Funcionó? | `guide.title` |
| yes | It takes about five minutes. You need a file of your daily sales, or one of our practice files further down this page. | Toma unos cinco minutos. Necesita un archivo con sus ventas diarias, o uno de nuestros archivos de práctica, más abajo en esta página. | `guide.intro` |
| yes | Step by step | Paso a paso | `guide.stepsTitle` |
| yes | Get your sales file | Consiga su archivo de ventas | `guide.step1.title` |
| changed | Most point-of-sale systems, such as Square, Clover, Toast, Shopify and Epos Now, can export your sales as a CSV or Excel file. On the first step, open Where do I get this file? for the exact clicks in your system, and choose the longest date range you can. A spreadsheet you keep yourself works too, as long as it has one column of dates and one column of sales. | La mayoría de los sistemas de punto de venta, como Square, Clover, Toast, Shopify y Epos Now, pueden exportar sus ventas como archivo CSV o Excel. En el primer paso, abra ¿De dónde saco este archivo? para ver los clics exactos en su sistema, y elija el periodo más largo que pueda. También sirve una hoja de cálculo que usted lleve, siempre que tenga una columna de fechas y una columna de ventas. | `guide.step1.body` |
| yes | A year or more of sales gives the clearest answers, because it lets us tell your change apart from the time of year. | Un año o más de ventas da las respuestas más claras, porque nos deja separar su cambio de la época del año. | `guide.step1.tip` |
| yes | Load it | Cárguelo | `guide.step2.title` |
| yes | Drop the file on the box, or press "Choose a file". We find the date and sales columns on our own. If we picked the wrong ones, change them in the two menus. Then look at the chart: it should look like your shop's year. | Suelte el archivo en el recuadro, o pulse "Elegir un archivo". Encontramos solos las columnas de fecha y de ventas. Si elegimos mal, cámbielas en los dos menús. Luego mire la gráfica: debe parecerse al año de su negocio. | `guide.step2.body` |
| yes | Describe the change | Describa el cambio | `guide.step3.title` |
| yes | Write a few words about what you changed, the day it started, and the day it ended, or tick "Still going". Tick the days of the week it applied to. If something else unusual happened in that time, like road works or a festival, add it as another event so it is not credited to your change. | Escriba unas palabras sobre lo que cambió, el día en que empezó y el día en que terminó, o marque "Sigue en marcha". Marque los días de la semana en que se aplicó. Si pasó algo más fuera de lo normal en ese tiempo, como obras en la calle o una feria, agréguelo como otro evento para que no se le atribuya a su cambio. | `guide.step3.body` |
| yes | Read the answer | Lea la respuesta | `guide.step4.title` |
| yes | The short answer comes first, with how sure we are: Fairly sure, Moderately sure, or Can't tell. When we can't tell, we leave the number out, because any single number would look more certain than it is. | Primero viene la respuesta corta, con qué tan seguros estamos: Bastante seguro, Medianamente seguro o No se puede saber. Cuando no se puede saber, no mostramos el número, porque cualquier número parecería más seguro de lo que es. | `guide.step4.body` |
| yes | Below it you see what the raw before-and-after numbers say, and why they mislead: weekdays, the season and your own growth all move sales, and we take those out. | Debajo verá lo que dicen los números sin ajustar de antes y después, y por qué engañan: los días de la semana, la temporada y su propio crecimiento mueven las ventas, y nosotros los descontamos. | `guide.step4.tip` |
| yes | Check your business health | Revise la salud de su negocio | `guide.step5.title` |
| yes | Open the "Business health" tab to see your typical week, whether you are growing compared with a year earlier, your slow season, and how long your cash would last through it. Numbers you type there are not saved. | Abra la pestaña "Salud del negocio" para ver su semana típica, si está creciendo comparado con un año antes, su temporada baja y cuánto le duraría su efectivo durante ella. Los números que escriba ahí no se guardan. | `guide.step5.body` |
| yes | Practice with made-up shops | Practique con negocios inventados | `guide.practiceTitle` |
| yes | Each one is a pretend shop with a change hidden inside. We know the true effect, so you can check the tool's answer against it. | Cada uno es un negocio inventado con un cambio escondido. Sabemos el efecto real, así que puede comparar la respuesta de la herramienta con él. | `guide.practiceIntro` |
| yes | CSV file | Archivo CSV | `guide.kindCsv` |
| yes | Excel file | Archivo Excel | `guide.kindExcel` |
| yes | Download {file} | Descargar {file} | `guide.download` |
| yes | What we fill in for you | Lo que llenamos por usted | `guide.enter` |
| yes | What you should see | Qué debería ver | `guide.expect` |
| yes | What did you change: {what} | Qué cambió: {what} | `guide.what` |
| yes | Started on: {date} | Empezó el: {date} | `guide.started` |
| yes | Ended on: {date} | Terminó el: {date} | `guide.ended` |
| yes | Tick "Still going" | Marque "Sigue en marcha" | `guide.stillGoing` |
| yes | Days: {days} | Días: {days} | `guide.days` |
| yes | all of them | todos | `guide.allDays` |
| yes | Another event: {event}, {start} to {end} | Otro evento: {event}, del {start} al {end} | `guide.alsoAdd` |
| yes | The true effect we hid in the file: {pct}. | El efecto real que escondimos en el archivo: {pct}. | `guide.truth` |
| yes | Practice files and your own files are read inside your browser. Nothing is uploaded. | Los archivos de práctica y los suyos se leen dentro de su navegador. No se sube nada. | `guide.privacy` |
| yes | Go to the app | Ir a la aplicación | `guide.start` |
| yes | Taquería El Sol | Taquería El Sol | `guide.practice.taqueria.name` |
| yes | Two years of daily sales, exported from a taco shop's register. In June 2025 it started a happy hour on Tuesdays, Wednesdays and Thursdays. | Dos años de ventas diarias, exportadas de la caja de una taquería. En junio de 2025 empezó una hora feliz los martes, miércoles y jueves. | `guide.practice.taqueria.story` |
| yes | Happy hour | Hora feliz | `guide.practice.taqueria.what` |
| yes | Yes, about +13%, and fairly sure. The raw numbers say only about +8%, because happy hour runs on slower weekdays. | Sí, alrededor de +13 %, y bastante seguros. Los números sin ajustar dicen solo +8 %, porque la hora feliz cae en días más flojos de la semana. | `guide.practice.taqueria.expect` |
| yes | Bloom Street Flowers | Bloom Street Flowers | `guide.practice.flowers.name` |
| yes | An item-by-item export: one row for every bouquet, stem and card sold. On April 1, 2025 the shop raised its prices 8%, and customers bought a little less. | Una exportación artículo por artículo: una fila por cada ramo, flor y tarjeta vendidos. El 1 de abril de 2025 la florería subió sus precios 8 %, y los clientes compraron un poco menos. | `guide.practice.flowers.story` |
| yes | Raised prices 8% | Subimos precios 8 % | `guide.practice.flowers.what` |
| yes | Little or no effect. The raw numbers say about +6%, but that is spring and the shop's growth, not the new prices. | Poco o ningún efecto. Los números sin ajustar dicen alrededor de +6 %, pero eso es la primavera y el crecimiento del negocio, no los precios nuevos. | `guide.practice.flowers.expect` |
| yes | Panadería La Espiga | Panadería La Espiga | `guide.practice.panaderia.name` |
| yes | A spreadsheet the owner keeps by hand, in Spanish. From September 8 to October 19, 2025, road works blocked the street. A neighborhood fair on September 12 to 14 brought extra customers. | Una hoja de cálculo que la dueña lleva a mano, en español. Del 8 de septiembre al 19 de octubre de 2025 hubo obras que cerraron la calle. Una feria del barrio del 12 al 14 de septiembre trajo clientes de más. | `guide.practice.panaderia.story` |
| yes | Road works | Obras en la calle | `guide.practice.panaderia.what` |
| yes | Neighborhood fair | Feria del barrio | `guide.practice.panaderia.event` |
| yes | No: sales fell by about 16%, and fairly sure. | No: las ventas bajaron alrededor de 16 %, y bastante seguros. | `guide.practice.panaderia.expect` |
| yes | Rolling Bites food truck | Camión de comida Rolling Bites | `guide.practice.foodtruck.name` |
| yes | Only five months of sales, June to October 2025. A new menu started on September 15. | Solo cinco meses de ventas, de junio a octubre de 2025. Un menú nuevo empezó el 15 de septiembre. | `guide.practice.foodtruck.story` |
| yes | New menu | Menú nuevo | `guide.practice.foodtruck.what` |
| yes | Can't tell, with no number. With this little data, and sales that swing a lot from day to day, an honest answer is "we don't know yet". The answer also says what would make it clearer. | No se puede saber, y sin número. Con tan pocos datos, y ventas que cambian mucho de un día a otro, la respuesta honesta es "todavía no sabemos". La respuesta también dice qué lo aclararía. | `guide.practice.foodtruck.expect` |
| yes | Your progress | Su avance | `progress.label` |
| yes | Your sales | Sus ventas | `progress.data` |
| yes | The change | El cambio | `progress.change` |
| yes | The answer | La respuesta | `progress.answer` |
| yes | Load a file of your daily sales. Want to see how it works first? Open a made-up shop below in one click. | Cargue un archivo de sus ventas diarias. ¿Quiere ver primero cómo funciona? Abra abajo un negocio inventado con un clic. | `data.intro` |
| changed | One column of dates and one of sales. Several yearly files can go in together. | Una columna de fechas y otra de ventas. Puede cargar varios archivos anuales juntos. | `data.whatFile` |
| yes | Made-up shops to try: | Negocios inventados para probar: | `data.tryShops` |
| yes | Try a different made-up shop | Probar otro negocio inventado | `data.tryAnother` |
| yes | Opening {shop}... | Abriendo {shop}... | `data.opening` |
| yes | {shop} is a made-up shop. We loaded its file and filled in its change for you, so you can see how the tool works. | {shop} es un negocio inventado. Cargamos su archivo y llenamos su cambio por usted, para que vea cómo funciona la herramienta. | `data.practiceNote` |
| yes | We picked these columns on our own. If either is wrong, choose the right one. | Elegimos estas columnas solos. Si alguna está mal, elija la correcta. | `data.columnsHint` |
| yes | Each point is one day. Check that this looks like your shop: busy and slow times where you expect them. | Cada punto es un día. Compruebe que se parece a su negocio: épocas fuertes y flojas donde las espera. | `data.chartHint` |
| yes | Looks right. Next: describe the change | Está bien. Siguiente: describa el cambio | `data.next` |
| yes | Next: see what we filled in | Siguiente: vea lo que llenamos | `data.nextDemo` |
| yes | Ran a 20%-off weekend promo | Hizo una promoción de 20 % de descuento los fines de semana | `sample.short` |
| yes | Started a weekday happy hour | Empezó una hora feliz entre semana | `guide.practice.taqueria.short` |
| yes | Raised prices 8% | Subió precios 8 % | `guide.practice.flowers.short` |
| yes | Road works blocked the street (Spanish Excel file) | Obras cerraron la calle (archivo Excel en español) | `guide.practice.panaderia.short` |
| yes | New menu, only 5 months of sales | Menú nuevo, solo 5 meses de ventas | `guide.practice.foodtruck.short` |
| yes | Tell us what you changed and when. We only use this to know which days to compare. | Díganos qué cambió y cuándo. Solo lo usamos para saber qué días comparar. | `form.intro` |
| yes | We filled this in for {shop}. Look it over, then press "Did it work?" at the bottom. | Llenamos esto por {shop}. Revíselo y luego pulse "¿Funcionó?" abajo. | `form.demoFilled` |
| yes | The start is the first day customers saw the change. If it is still running, tick "Still going". | El inicio es el primer día en que los clientes vieron el cambio. Si sigue, marque "Sigue en marcha". | `form.datesHint` |
| yes | Untick the days the change did not run. For a Tuesday-only special, tick only Tuesday. | Desmarque los días en que no hubo cambio. Para una oferta solo de martes, marque solo el martes. | `form.daysHint` |
| yes | We compare days with the change against similar days without it, after taking out weekdays, the time of year and your growth. It takes a few seconds. | Comparamos los días con el cambio contra días parecidos sin él, después de descontar el día de la semana, la época del año y su crecimiento. Toma unos segundos. | `form.submitHint` |
| yes | In plain words: your change very likely raised sales. This is about sales, not profit, so weigh it against what the change costs you. | En pocas palabras: su cambio muy probablemente subió las ventas. Esto mide ventas, no ganancias, así que compárelo con lo que le cuesta el cambio. | `meaning.yesUp` |
| yes | In plain words: it probably helped, but by a small or uncertain amount. Worth keeping if it costs little; check again in a few months. | En pocas palabras: probablemente ayudó, pero poco o con duda. Vale la pena mantenerlo si cuesta poco; revise otra vez en unos meses. | `meaning.probablyUp` |
| yes | In plain words: we are fairly confident the change did not move sales much in either direction. If it costs you money or effort, you may not need it. | En pocas palabras: estamos bastante seguros de que el cambio no movió mucho las ventas en ninguna dirección. Si le cuesta dinero o esfuerzo, quizás no lo necesite. | `meaning.littleOrNone` |
| yes | In plain words: there is not enough information yet to say. This is not a "no". Below is what would make the answer clearer. | En pocas palabras: todavía no hay suficiente información para decirlo. Esto no es un "no". Abajo dice qué aclararía la respuesta. | `meaning.cantTell` |
| yes | In plain words: your change very likely lowered sales. If it is still running, think about whether it is worth it. | En pocas palabras: su cambio muy probablemente bajó las ventas. Si sigue vigente, piense si vale la pena. | `meaning.noDown` |
| yes | In plain words: it may have lowered sales a little, but we are not sure. Keep an eye on it. | En pocas palabras: quizás bajó un poco las ventas, pero no estamos seguros. Vigílelo. | `meaning.probablyDown` |
| yes | You can change the dates or days above and press "Did it work?" again. | Puede cambiar las fechas o los días arriba y pulsar "¿Funcionó?" otra vez. | `answer.refusedHelp` |
| yes | Answer key for {shop} | Respuesta correcta para {shop} | `reveal.title` |
| yes | The true effect we hid in this made-up data: {pct}. | El efecto real que escondimos en estos datos inventados: {pct}. | `reveal.truth` |
| yes | Our answer: {pct}, likely between {lo} and {hi}. | Nuestra respuesta: {pct}, probablemente entre {lo} y {hi}. | `reveal.ours` |
| yes | Our range: {lo} to {hi}, with no single number shown. | Nuestro rango: de {lo} a {hi}, sin mostrar un solo número. | `reveal.oursRange` |
| yes | The true effect is inside our range, so the answer got it right. | El efecto real está dentro de nuestro rango, así que la respuesta acertó. | `reveal.inside` |
| yes | The true effect is outside our range. A 90% range misses about 1 time in 10, so this can happen. | El efecto real está fuera de nuestro rango. Un rango del 90 % falla más o menos 1 vez de cada 10, así que puede pasar. | `reveal.outside` |
| yes | There was a real effect, but this little data cannot show it. Saying "can't tell" is the honest answer; a tool that printed a number here would be guessing. | Había un efecto real, pero tan pocos datos no lo pueden mostrar. Decir "no se puede saber" es la respuesta honesta; una herramienta que mostrara un número aquí estaría adivinando. | `reveal.cantTell` |
| yes | Help me read this answer | Ayúdeme a leer esta respuesta | `help.title` |
| yes | Fairly sure, Moderately sure, Can't tell | Bastante seguro, Medianamente seguro, No se puede saber | `help.labels.term` |
| yes | How much to trust the answer. "Fairly sure" means both of our checks agree. "Can't tell" means the data cannot separate your change from ordinary ups and downs, so we do not give a single number. | Cuánto confiar en la respuesta. "Bastante seguro" quiere decir que nuestras dos comprobaciones coinciden. "No se puede saber" quiere decir que los datos no pueden separar su cambio de las subidas y bajadas normales, así que no damos un solo número. | `help.labels.body` |
| yes | Likely between | Probablemente entre | `help.range.term` |
| yes | The range the real effect most likely falls in. If you could rerun the same change many times, the true effect would land inside this range about 9 times out of 10. | El rango donde lo más probable es que esté el efecto real. Si pudiera repetir el mismo cambio muchas veces, el efecto real caería dentro de este rango unas 9 veces de cada 10. | `help.range.body` |
| yes | The raw numbers | Los números sin ajustar | `help.raw.term` |
| yes | A plain before-and-after comparison. It is often wrong, because weekdays, the time of year and your growth move sales too. Our answer takes those out. | Una comparación simple de antes y después. Muchas veces se equivoca, porque el día de la semana, la época del año y su crecimiento también mueven las ventas. Nuestra respuesta los descuenta. | `help.raw.body` |
| yes | The chance check | La prueba del azar | `help.chance.term` |
| yes | We pretend your change happened at many other times when nothing changed, and see how often sales moved this much anyway. If that happens a lot, a real effect is hard to tell apart from luck. | Hacemos como si su cambio hubiera pasado en muchos otros momentos en que no cambió nada, y vemos qué tan seguido las ventas se movieron así de todos modos. Si pasa mucho, es difícil separar un efecto real de la suerte. | `help.chance.body` |
| yes | What this is not | Lo que esto no es | `help.notAdvice.term` |
| yes | It measures sales, not profit, and it cannot see things you did not tell it about. Use it as one input to your decision, not as the decision. | Mide ventas, no ganancias, y no puede ver cosas que usted no le contó. Úselo como un dato más para decidir, no como la decisión. | `help.notAdvice.body` |
| yes | Copy the answer | Copiar la respuesta | `btn.copyAnswer` |
| yes | Copied. You can paste it into a message or your notes. | Copiado. Puede pegarlo en un mensaje o en sus notas. | `copy.done` |
| yes | Copying is blocked here. Select this text and copy it: | Aquí no se puede copiar automáticamente. Seleccione este texto y cópielo: | `copy.manual` |
| yes | From Did It Work?, using {days} open days of sales from {first} to {last}. The change started {start}. | De ¿Funcionó?, con {days} días abiertos de ventas, del {first} al {last}. El cambio empezó el {start}. | `copy.footer` |
| yes | Questions it can answer | Preguntas que puede responder | `guide.questionsTitle` |
| yes | Did my happy hour, promo or new menu bring in more sales? | ¿Mi hora feliz, promoción o menú nuevo trajo más ventas? | `guide.question1` |
| yes | Did raising my prices cost me sales? | ¿Subir mis precios me costó ventas? | `guide.question2` |
| yes | How much did the road works or the closure next door hurt? | ¿Cuánto me afectaron las obras o el cierre del local de al lado? | `guide.question3` |
| yes | It works best with at least a few months of daily sales before the change and a few weeks after it. | Funciona mejor con al menos unos meses de ventas diarias antes del cambio y unas semanas después. | `guide.notFor` |
| yes | Open this shop in the app | Abrir este negocio en la aplicación | `guide.openShop` |
| yes | Opening it loads the file and fills in the change for you. Or download the file and load it yourself, the way you would load your own. | Al abrirlo se carga el archivo y se llena el cambio por usted. O descargue el archivo y cárguelo usted, como cargaría el suyo. | `guide.openHint` |
| new | Where do I get this file? | ¿De dónde saco este archivo? | `pos.title` |
| new | Which system do you use? | ¿Qué sistema usa? | `pos.pick` |
| new | Checked with a real file. | Probado con un archivo real. | `pos.checked` |
| new | We have not seen a real file from {pos} yet. If it does not load, the message will say why. | Todavía no hemos visto un archivo real de {pos}. Si no carga, el mensaje le dirá por qué. | `pos.unchecked` |
| new | Square | Square | `pos.square.name` |
| new | Sign in to your Square Dashboard on a computer. | Entre a su Square Dashboard desde una computadora. | `pos.square.step1` |
| new | Open Transactions (on some accounts: Orders & payments, then Transactions). | Abra Transactions (en algunas cuentas: Orders & payments y luego Transactions). | `pos.square.step2` |
| new | Set the date range as wide as it goes. | Ponga el periodo más largo posible. | `pos.square.step3` |
| new | Choose Export, then Transactions CSV. | Elija Export y luego Transactions CSV. | `pos.square.step4` |
| new | One row per sale is fine; we add up each day. The daily Sales summary export puts the days across the top, which we cannot read. | Está bien una fila por venta; nosotros sumamos cada día. El resumen diario de ventas pone los días a lo ancho, y ese no lo podemos leer. | `pos.square.note` |
| new | Clover | Clover | `pos.clover.name` |
| new | Sign in to your Clover web Dashboard. | Entre a su Clover Dashboard en la web. | `pos.clover.step1` |
| new | Open Reports, then Sales report. | Abra Reports y luego Sales report. | `pos.clover.step2` |
| new | Pick a custom range of up to one year, and set View by to Daily sales. | Elija un periodo de hasta un año y en View by ponga Daily sales. | `pos.clover.step3` |
| new | Choose Options, then Export. | Elija Options y luego Export. | `pos.clover.step4` |
| new | Clover exports one year at a time. Export each year, then load all the files together. | Clover exporta un año a la vez. Exporte cada año y luego cargue todos los archivos juntos. | `pos.clover.note` |
| new | Toast | Toast | `pos.toast.name` |
| new | Sign in to Toast Web. You need the Sales Reports permission. | Entre a Toast Web. Necesita el permiso Sales Reports. | `pos.toast.step1` |
| new | Open Reports, then Sales, then Sales breakdown. | Abra Reports, luego Sales y luego Sales breakdown. | `pos.toast.step2` |
| new | Group by Sale Date and set the widest date range. | Agrupe por Sale Date y ponga el periodo más largo. | `pos.toast.step3` |
| new | Download it as CSV or Excel. | Descárguelo como CSV o Excel. | `pos.toast.step4` |
| new | If you download orders instead, we use the Amount column (before tax and tip) and skip voided orders. | Si descarga los pedidos, usamos la columna Amount (antes de impuestos y propinas) y dejamos fuera los pedidos anulados. | `pos.toast.note` |
| new | Shopify | Shopify | `pos.shopify.name` |
| new | In Shopify admin, open Analytics, then Reports. | En el panel de Shopify, abra Analytics y luego Reports. | `pos.shopify.step1` |
| new | Open Total sales over time. | Abra Total sales over time. | `pos.shopify.step2` |
| new | Set a custom date range and show it by day. | Ponga un periodo personalizado y muéstrelo por día. | `pos.shopify.step3` |
| new | Open the menu with three dots, then Export, then CSV. | Abra el menú de tres puntos, luego Export y luego CSV. | `pos.shopify.step4` |
| new | Shopify exports at most 1,000 rows, about two and a half years of days. For more, export in pieces and load them together. | Shopify exporta como máximo 1,000 filas, unos dos años y medio de días. Para más, exporte por partes y cárguelas juntas. | `pos.shopify.note` |
| new | Epos Now | Epos Now | `pos.epos.name` |
| new | Sign in to the Epos Now Back Office. | Entre al Back Office de Epos Now. | `pos.epos.step1` |
| new | Open Reporting, then Downloader, then Accounting, then Tax Summary. | Abra Reporting, luego Downloader, luego Accounting y luego Tax Summary. | `pos.epos.step2` |
| new | Choose + Generate, set the start and end dates, then Generate. | Elija + Generate, ponga la fecha de inicio y de fin, y luego Generate. | `pos.epos.step3` |
| new | Download the file from the Reports Hub. | Descargue el archivo desde el Reports Hub. | `pos.epos.step4` |
| new | This report has one row per day and goes back further than the live reports. We use the Nett column, which is before tax. | Este informe tiene una fila por día y llega más atrás que los informes en vivo. Usamos la columna Nett, que es antes de impuestos. | `pos.epos.note` |
| new | My own spreadsheet | Mi propia hoja de cálculo | `pos.sheet.name` |
| new | Put the dates in one column and each day's sales in the next. | Ponga las fechas en una columna y las ventas de cada día en la siguiente. | `pos.sheet.step1` |
| new | Save it as CSV or Excel (.xlsx). | Guárdela como CSV o Excel (.xlsx). | `pos.sheet.step2` |
| new | A header row such as Date and Sales helps. Days with no sales can be left out or entered as 0. | Ayuda una fila de títulos como Fecha y Ventas. Los días sin ventas puede dejarlos fuera o poner 0. | `pos.sheet.note` |
| new | These files have different columns, so they may be different reports. Load one at a time, or export the same report for each period. | Estos archivos tienen columnas distintas, así que pueden ser informes distintos. Cárguelos de uno en uno, o exporte el mismo informe para cada periodo. | `data.mixedFiles` |
| new | {n} days were in more than one file. We counted each of those days once. | {n} días estaban en más de un archivo. Contamos cada uno de esos días una sola vez. | `data.overlap` |
| new | This file has the days across the top, one per column. Export the report with one row per day or per sale instead. Where do I get this file? (below) shows how. | Este archivo tiene los días a lo ancho, uno por columna. Exporte el informe con una fila por día o por venta. ¿De dónde saco este archivo? (abajo) le explica cómo. | `data.daysAcross` |
| new | A plain before-and-after can mislead you | Un simple antes y después lo puede engañar | `hero.title` |
| new | Taquería El Sol started a happy hour on Tuesdays, Wednesdays and Thursdays. | La Taquería El Sol empezó una hora feliz los martes, miércoles y jueves. | `hero.example` |
| new | Sales after vs. before | Ventas después vs. antes | `hero.posSays` |
| new | Did It Work? | ¿Funcionó? | `hero.weSay` |
| new | likely between {lo} and {hi} | probablemente entre {lo} y {hi} | `hero.range` |
| new | Happy hour runs on slow weekdays, so the plain comparison mixes the change up with which days it covers. We take out weekdays, the time of year and the shop's own growth first. | La hora feliz cae en días flojos de la semana, así que la comparación simple mezcla el cambio con los días que cubre. Nosotros quitamos primero los días de la semana, la época del año y el crecimiento del propio negocio. | `hero.why` |
| new | When your sales are too bumpy to tell, we say so instead of guessing. | Cuando sus ventas varían demasiado para saberlo, se lo decimos en vez de adivinar. | `hero.cantTell` |
| new | Free. English and Spanish. No account. Your sales stay on your phone or computer. | Gratis. En inglés y español. Sin cuenta. Sus ventas se quedan en su teléfono o computadora. | `hero.promises` |
| new | Open this example | Abrir este ejemplo | `hero.try` |
| new | A plain before-and-after says {pct} | Un simple antes y después dice {pct} | `answer.compareRaw` |
| new | After weekdays, season and growth: {pct} | Quitando días de la semana, época del año y crecimiento: {pct} | `answer.compareOurs` |
| new | Was this useful? | ¿Le sirvió? | `feedback.title` |
| new | Yes | Sí | `feedback.yes` |
| new | No | No | `feedback.no` |
| new | Confusing | No se entiende | `feedback.confusing` |
| new | Anything to add? (optional) | ¿Algo que agregar? (opcional) | `feedback.comment` |
| new | This sends only your choice, your comment and which kind of answer you got. Never your sales. Please leave sales numbers out of the comment. | Esto envía solo su elección, su comentario y qué tipo de respuesta recibió. Nunca sus ventas. Por favor no ponga cifras de ventas en el comentario. | `feedback.privacy` |
| new | Send | Enviar | `feedback.send` |
| new | Thank you. Every reply is read. | Gracias. Leemos cada respuesta. | `feedback.sent` |
| new | We could not send that. Check your connection and try again. | No pudimos enviarlo. Revise su conexión e intente de nuevo. | `feedback.failed` |
| new | Print or save as PDF | Imprimir o guardar como PDF | `btn.print` |
| new | Planning a change? See how long to run it | ¿Piensa hacer un cambio? Vea cuánto tiempo mantenerlo | `plan.title` |
| new | We use your own sales. We pretend some recent weeks got a boost, run the same check the answer uses, and see how soon it would have caught the boost 8 times out of 10. | Usamos sus propias ventas. Hacemos como si algunas semanas recientes hubieran tenido un aumento, aplicamos la misma revisión que usa la respuesta y vemos qué tan pronto lo habría detectado 8 de cada 10 veces. | `plan.intro` |
| new | Work it out | Calcularlo | `plan.go` |
| new | Working it out... | Calculando... | `plan.working` |
| new | If the change adds | Si el cambio sube las ventas | `plan.size` |
| new | Every day | Todos los días | `plan.every` |
| new | Mon, Wed and Fri only | Solo lunes, miércoles y viernes | `plan.alternate` |
| new | about {n} weeks | unas {n} semanas | `plan.weeks` |
| new | more than 12 weeks | más de 12 semanas | `plan.longer` |
| new | Running the change every day puts it on more days, so a boost of the same size usually shows sooner. Running it only on some days takes longer, but days with and without the change sit side by side, which helps when you cannot run it every day. A change that builds slowly may take longer than this. | Hacer el cambio todos los días lo pone en más días, así que un aumento del mismo tamaño suele notarse antes. Hacerlo solo algunos días tarda más, pero los días con y sin el cambio quedan lado a lado, lo que ayuda cuando no puede hacerlo todos los días. Un cambio que crece poco a poco puede tardar más. | `plan.read` |
| new | We need about five months of your sales to work this out. | Necesitamos unos cinco meses de sus ventas para calcularlo. | `plan.tooShort` |
| new | We could not work this out for this file. | No pudimos calcularlo para este archivo. | `plan.failed` |
| new | Did it pay? | ¿Valió la pena? | `payoff.title` |
| new | Sales are not profit. Two numbers turn this answer into money left over each week. They stay on this page. | Ventas no es lo mismo que ganancia. Dos números convierten esta respuesta en el dinero que queda cada semana. No salen de esta página. | `payoff.intro` |
| new | What does the change cost you each week? | ¿Cuánto le cuesta el cambio cada semana? | `payoff.cost` |
| new | Staff hours, discounts given away, ads. Enter 0 if nothing. | Horas de personal, descuentos que regala, anuncios. Escriba 0 si no cuesta nada. | `payoff.costHint` |
| new | Of each $100 in sales, how many dollars are left after paying for the goods sold? | De cada $100 en ventas, ¿cuántos dólares le quedan después de pagar la mercancía vendida? | `payoff.kept` |
| new | Your bookkeeper or your point-of-sale margin report can tell you. For example, 35. | Su contador o el informe de margen de su punto de venta se lo puede decir. Por ejemplo, 35. | `payoff.keptHint` |
| new | Please enter a weekly cost of 0 or more, like 120. | Escriba un costo semanal de 0 o más, por ejemplo 120. | `payoff.errorCost` |
| new | Please enter a number above 0 and up to 100, like 35. | Escriba un número mayor que 0 y hasta 100, por ejemplo 35. | `payoff.errorKept` |
| new | Before the change, these days brought in about {base} a week. | Antes del cambio, estos días dejaban unos {base} a la semana en ventas. | `payoff.base` |
| new | After the cost of goods and the change's own cost, the change leaves between {lo} and {hi} a week ({mid} at our middle estimate). | Después del costo de la mercancía y del costo del propio cambio, el cambio deja entre {lo} y {hi} a la semana ({mid} según nuestra estimación central). | `payoff.result` |
| new | So it likely pays for itself. | Así que probablemente se paga solo. | `payoff.pays` |
| new | So it likely does not pay for itself. | Así que probablemente no se paga solo. | `payoff.doesNot` |
| new | So we can't tell yet whether it pays for itself. | Así que todavía no podemos saber si se paga solo. | `payoff.cantTell` |
