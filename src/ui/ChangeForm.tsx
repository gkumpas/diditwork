import { useState } from 'preact/hooks';
import type { ChangeSpec, DatedEvent } from '../types';
import { t as tr, useT } from '../i18n/i18n';
import { isCopyKey } from './practice';

interface Props {
  /** Prefilled values (a demo shop's change), or null for an empty form. */
  initial: ChangeSpec | null;
  /** The demo shop's name when the form was filled in for the person. */
  demoName?: string;
  busy: boolean;
  onSubmit(change: ChangeSpec): void;
}

const ALL_DAYS = [true, true, true, true, true, true, true];
const DAY_INDEX = [0, 1, 2, 3, 4, 5, 6];

const val = (e: Event) => (e.currentTarget as HTMLInputElement).value;

/** A label as shown: a demo's label is a copy key, anything else is the owner's own words. */
export function changeName(label: string): string {
  return isCopyKey(label) ? tr(label) : label;
}

/** Problems with the form as i18n keys, in the order the fields appear. */
function validate(c: ChangeSpec, stillGoing: boolean, end: string): string[] {
  const errs: string[] = [];
  if (!c.label.trim()) errs.push('form.errorLabel');
  if (!c.start) errs.push('form.errorStart');
  if (!stillGoing && !end) errs.push('form.errorEnd');
  else if (!stillGoing && c.start && end < c.start) errs.push('refusal.endBeforeStart');
  if (!c.weekdays.some(Boolean)) errs.push('form.errorDays');
  if (c.otherEvents.some((e) => !e.label.trim() || !e.start || !e.end || e.end < e.start)) errs.push('form.errorEvent');
  return errs;
}

/** Step 2: what changed, when, on which days, whether open days changed, and other unusual events. */
export function ChangeForm({ initial, demoName, busy, onSubmit }: Props) {
  const t = useT();
  const [label, setLabel] = useState(initial?.label ?? '');
  const [start, setStart] = useState(initial?.start ?? '');
  const [end, setEnd] = useState(initial?.end ?? '');
  const [stillGoing, setStillGoing] = useState(initial ? initial.end === null : false);
  const [weekdays, setWeekdays] = useState<boolean[]>(initial?.weekdays ?? ALL_DAYS);
  const [openDays, setOpenDays] = useState(initial?.changesOpenDays ?? false);
  const [events, setEvents] = useState<DatedEvent[]>(initial?.otherEvents ?? []);
  const [errors, setErrors] = useState<string[]>([]);

  const setEvent = (i: number, patch: Partial<DatedEvent>) => {
    setEvents(events.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  };

  const submit = (e: Event) => {
    e.preventDefault();
    const change: ChangeSpec = {
      label: isCopyKey(label) ? label : label.trim(),
      start,
      end: stillGoing ? null : end,
      weekdays,
      changesOpenDays: openDays,
      otherEvents: events.map((ev) => ({ ...ev, label: ev.label.trim() })),
    };
    const errs = validate(change, stillGoing, end);
    setErrors(errs);
    if (!errs.length) onSubmit(change);
  };

  return (
    <section class="card step" aria-labelledby="step-change">
      <h2 id="step-change">{t('step.change')}</h2>
      {demoName ? (
        <p class="callout" role="note">
          {t('form.demoFilled', { shop: demoName })}
        </p>
      ) : (
        <p class="step-intro">{t('form.intro')}</p>
      )}
      <form onSubmit={submit} noValidate>
        <label class="field">
          <span class="field-label">{t('form.what')}</span>
          <input
            type="text"
            aria-describedby="what-hint"
            value={changeName(label)}
            onInput={(e) => {
              setLabel(val(e));
            }}
          />
        </label>
        <p class="hint" id="what-hint">
          {t('form.whatHint')}
        </p>

        <div class="row">
          <label class="field">
            <span class="field-label">{t('form.started')}</span>
            <input
              type="date"
              value={start}
              onInput={(e) => {
                setStart(val(e));
              }}
            />
          </label>
          <label class="field">
            <span class="field-label">{t('form.ended')}</span>
            <input
              type="date"
              value={stillGoing ? '' : end}
              disabled={stillGoing}
              onInput={(e) => {
                setEnd(val(e));
              }}
            />
          </label>
        </div>
        <label class="check">
          <input
            type="checkbox"
            checked={stillGoing}
            onChange={(e) => {
              setStillGoing((e.currentTarget as HTMLInputElement).checked);
            }}
          />
          <span>{t('form.stillGoing')}</span>
        </label>
        <p class="hint">{t('form.datesHint')}</p>

        <fieldset>
          <legend>{t('form.days')}</legend>
          <p class="hint">{t('form.daysHint')}</p>
          <div class="weekdays">
            {DAY_INDEX.map((i) => (
              <label class="check day" key={i}>
                <input
                  type="checkbox"
                  checked={weekdays[i]}
                  onChange={(e) => {
                    const next = [...weekdays];
                    next[i] = (e.currentTarget as HTMLInputElement).checked;
                    setWeekdays(next);
                  }}
                />
                <span>{t(`weekday.${i}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>{t('form.openDays')}</legend>
          <p class="hint">{t('form.openDaysHint')}</p>
          <div class="row">
            <label class="check">
              <input
                type="radio"
                name="openDays"
                checked={openDays}
                onChange={() => {
                  setOpenDays(true);
                }}
              />
              <span>{t('form.yes')}</span>
            </label>
            <label class="check">
              <input
                type="radio"
                name="openDays"
                checked={!openDays}
                onChange={() => {
                  setOpenDays(false);
                }}
              />
              <span>{t('form.no')}</span>
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>{t('form.otherEvents')}</legend>
          <p class="hint">{t('form.otherEventsHint')}</p>
          {events.map((ev, i) => (
            <div class="event" key={i}>
              <label class="field">
                <span class="field-label">{t('form.eventName')}</span>
                <input
                  type="text"
                  value={changeName(ev.label)}
                  onInput={(e) => {
                    setEvent(i, { label: val(e) });
                  }}
                />
              </label>
              <div class="row">
                <label class="field">
                  <span class="field-label">{t('form.eventStart')}</span>
                  <input
                    type="date"
                    value={ev.start}
                    onInput={(e) => {
                      setEvent(i, { start: val(e) });
                    }}
                  />
                </label>
                <label class="field">
                  <span class="field-label">{t('form.eventEnd')}</span>
                  <input
                    type="date"
                    value={ev.end}
                    onInput={(e) => {
                      setEvent(i, { end: val(e) });
                    }}
                  />
                </label>
              </div>
              <button
                type="button"
                class="btn btn-secondary"
                onClick={() => {
                  setEvents(events.filter((_, j) => j !== i));
                }}
              >
                {t('btn.remove')}
              </button>
            </div>
          ))}
          <button
            type="button"
            class="btn btn-secondary"
            onClick={() => {
              setEvents([...events, { label: '', start: '', end: '' }]);
            }}
          >
            {t('btn.addEvent')}
          </button>
        </fieldset>

        {errors.length ? (
          <ul class="error" role="alert">
            {errors.map((k) => (
              <li key={k}>{t(k)}</li>
            ))}
          </ul>
        ) : null}

        <p class="hint submit-hint">{t('form.submitHint')}</p>
        <button type="submit" class="btn btn-primary" disabled={busy}>
          {t('btn.check')}
        </button>
      </form>
    </section>
  );
}
