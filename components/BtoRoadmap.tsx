'use client';

import { useMemo, useState } from 'react';
import {
  calculateRoadmap,
  monthLabel,
  ROADMAP_DEFAULTS,
  validateRoadmap,
  type RoadmapInputs,
  type RoadmapPerson,
} from '@/lib/roadmap';
import styles from './BtoRoadmap.module.css';

const STORE_KEY = 'bto-roadmap-v1';

const money = (n: number) =>
  new Intl.NumberFormat('en-SG', {
    style: 'currency',
    currency: 'SGD',
    maximumFractionDigits: 0,
  }).format(n);

type StringNumbers<T> = {
  [K in keyof T]: T[K] extends number ? string : T[K];
};

type Values = StringNumbers<Omit<RoadmapInputs, 'people'>> & {
  people: [StringNumbers<RoadmapPerson>, StringNumbers<RoadmapPerson>];
};

function initial(): Values {
  return {
    ...ROADMAP_DEFAULTS,
    price: String(ROADMAP_DEFAULTS.price),
    marketValue: String(ROADMAP_DEFAULTS.marketValue),
    loan: String(ROADMAP_DEFAULTS.loan),
    grant: String(ROADMAP_DEFAULTS.grant),
    rate: String(ROADMAP_DEFAULTS.rate),
    years: String(ROADMAP_DEFAULTS.years),
    signingFees: String(ROADMAP_DEFAULTS.signingFees),
    keyFees: String(ROADMAP_DEFAULTS.keyFees),
    renovation: String(ROADMAP_DEFAULTS.renovation),
    emergencyCash: String(ROADMAP_DEFAULTS.emergencyCash),
    cpfReserve: String(ROADMAP_DEFAULTS.cpfReserve),
    people: ROADMAP_DEFAULTS.people.map((p) => ({
      ...p,
      cash: String(p.cash),
      cpf: String(p.cpf),
      monthlyCash: String(p.monthlyCash),
      monthlyCpf: String(p.monthlyCpf),
      annualGrowth: String(p.annualGrowth),
    })) as Values['people'],
  } as Values;
}

function toInput(v: Values): RoadmapInputs {
  const num = (s: string) => (s.trim() === '' ? NaN : Number(s));
  return {
    ...v,
    price: num(v.price),
    marketValue: num(v.marketValue),
    loan: num(v.loan),
    grant: num(v.grant),
    rate: num(v.rate),
    years: num(v.years),
    signingFees: num(v.signingFees),
    keyFees: num(v.keyFees),
    renovation: num(v.renovation),
    emergencyCash: num(v.emergencyCash),
    cpfReserve: num(v.cpfReserve),
    people: v.people.map((p) => ({
      ...p,
      cash: num(p.cash),
      cpf: num(p.cpf),
      monthlyCash: num(p.monthlyCash),
      monthlyCpf: num(p.monthlyCpf),
      annualGrowth: num(p.annualGrowth),
    })) as RoadmapInputs['people'],
  } as RoadmapInputs;
}

const dateFields = [
  ['startMonth', 'Savings start month'],
  ['bookingMonth', 'Flat booking'],
  ['signingMonth', 'Agreement signing'],
  ['keysMonth', 'Key collection'],
  ['renovationMonth', 'Renovation starts'],
] as const;

const personMetricKeys = [
  'cash',
  'cpf',
  'monthlyCash',
  'monthlyCpf',
  'annualGrowth',
] as const;

type PersonMetricKey = (typeof personMetricKeys)[number];

const personMetricLabels: Record<PersonMetricKey, string> = {
  cash: 'Cash now',
  cpf: 'CPF OA now',
  monthlyCash: 'Monthly cash saving',
  monthlyCpf: 'Monthly CPF addition',
  annualGrowth: 'Annual growth assumption (%)',
};

function personMetricHint(key: PersonMetricKey): string {
  if (key === 'annualGrowth') {
    return 'Applied every 12 months to monthly additions; enter 0 if unsure.';
  }
  if (key.startsWith('monthly')) {
    return 'Amount at the entered start month, after expenses. Added at month end.';
  }
  return 'Starting balance available for this plan.';
}

export default function BtoRoadmap() {
  const [values, setValues] = useState<Values>(initial);
  const [saveEnabled, setSaveEnabled] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(0);

  const input = useMemo(() => toInput(values), [values]);
  const errors = useMemo(() => validateRoadmap(input), [input]);
  const result = useMemo(
    () => (Object.keys(errors).length ? null : calculateRoadmap(input)),
    [input, errors],
  );

  const set = (key: keyof RoadmapInputs, value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  const setPersonField = (
    personIndex: number,
    key: keyof StringNumbers<RoadmapPerson>,
    value: string,
  ) => {
    setValues((v) => {
      const people = [...v.people] as Values['people'];
      people[personIndex] = { ...people[personIndex], [key]: value };
      return { ...v, people };
    });
  };

  const field = (
    key: keyof RoadmapInputs,
    label: string,
    hint: string,
    min = 0,
    step: number | 'any' = 'any',
  ) => {
    const monetary = !['rate', 'years'].includes(key);
    const control = (
      <input
        id={`roadmap-${key}`}
        type="number"
        inputMode="decimal"
        min={min}
        step={step}
        value={String(values[key])}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={`roadmap-${key}-hint${errors[key] ? ` roadmap-${key}-error` : ''}`}
      />
    );
    return (
      <label className={styles.field} key={key} htmlFor={`roadmap-${key}`}>
        {label}
        {monetary ? (
          <span className={styles.currencyInput}>
            <span>S$</span>
            {control}
          </span>
        ) : (
          control
        )}
        <small id={`roadmap-${key}-hint`}>{hint}</small>
        {errors[key] && (
          <small className={styles.error} id={`roadmap-${key}-error`}>
            {errors[key]}
          </small>
        )}
      </label>
    );
  };

  const loadSaved = () => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) {
        setSaveMessage('No saved example on this browser yet.');
        return;
      }
      const parsed = JSON.parse(raw);
      if (parsed?.version !== 1 || !parsed.values || typeof parsed.values !== 'object') {
        throw new Error();
      }
      const candidate = parsed.values as Values;
      if (!candidate.people || !Array.isArray(candidate.people) || candidate.people.length !== 2) {
        throw new Error();
      }
      const check = validateRoadmap(toInput(candidate));
      if (Object.keys(check).length) throw new Error();
      setValues(candidate);
      setSaveEnabled(true);
      setSaveMessage('Saved assumptions loaded from this browser.');
    } catch {
      setSaveMessage('Could not load a valid saved scenario.');
    }
  };

  const save = () => {
    if (!saveEnabled) return;
    try {
      if (Object.keys(errors).length) {
        setSaveMessage('Fix highlighted fields before saving.');
        return;
      }
      localStorage.setItem(STORE_KEY, JSON.stringify({ version: 1, values }));
      setSaveMessage('Saved on this browser.');
    } catch {
      setSaveMessage('Browser storage is unavailable; this scenario was not saved.');
    }
  };

  const reset = () => {
    setValues(initial());
    setSaveEnabled(false);
    try {
      localStorage.removeItem(STORE_KEY);
      setSaveMessage('Example restored and any browser-saved scenario removed.');
    } catch {
      setSaveMessage(
        'Example restored. Browser storage is unavailable; saved-data removal could not be confirmed.',
      );
    }
  };

  const handleSaveOptInChange = (checked: boolean) => {
    setSaveEnabled(checked);
    if (!checked) {
      try {
        localStorage.removeItem(STORE_KEY);
        setSaveMessage('Saving disabled and any saved scenario removed from this browser.');
      } catch {
        setSaveMessage(
          'Saving disabled. Browser storage is unavailable; saved-data removal could not be confirmed.',
        );
      }
    } else {
      setSaveMessage('Saving is enabled; press Save scenario to store current inputs.');
    }
  };

  const runwayMax = result ? Math.max(1, ...result.months.flatMap((m) => [m.cash, m.cpf])) : 1;
  const runwayMin = result ? Math.min(0, ...result.months.flatMap((m) => [m.cash, m.cpf])) : 0;
  const maxLoanBalance = result ? Math.max(1, ...result.loanSchedule.map((y) => y.balance)) : 1;
  const zeroY = 12 + (runwayMax / (runwayMax - runwayMin || 1)) * 66;

  const loanPoints =
    result?.loanSchedule
      .map((y, i) => {
        const x =
          8 + (result.loanSchedule.length < 2 ? 0 : (i * 88) / (result.loanSchedule.length - 1));
        const yPos = 96 - (y.balance / maxLoanBalance) * 82;
        return `${x},${yPos}`;
      })
      .join(' ') ?? '';

  const points = (key: 'cash' | 'cpf') =>
    result?.months
      .map((m, i) => {
        const x = 8 + (result.months.length < 2 ? 0 : (i * 88) / (result.months.length - 1));
        const yPos = 12 + ((runwayMax - m[key]) / (runwayMax - runwayMin || 1)) * 66;
        return `${x},${yPos}`;
      })
      .join(' ') ?? '';

  const selected =
    result?.months[Math.min(selectedMonth, Math.max(0, (result?.months.length ?? 1) - 1))];

  return (
    <div className={styles.roadmap}>
      <form
        className={styles.form}
        onSubmit={(e) => e.preventDefault()}
        aria-label="BTO financial roadmap assumptions"
        id="roadmap-assumptions"
      >
        <a className={styles.jumpLink} href="#roadmap-results">
          View funding timeline ↓
        </a>

        <fieldset>
          <legend>1. Dates and flat</legend>
          <div className={styles.fields}>
            {dateFields.map(([key, label]) => (
              <label className={styles.field} key={key} htmlFor={`roadmap-${key}`}>
                {label}
                <input
                  id={`roadmap-${key}`}
                  type="month"
                  value={values[key]}
                  onChange={(e) => set(key, e.target.value)}
                  aria-invalid={Boolean(errors[key])}
                  aria-describedby={errors[key] ? `roadmap-${key}-error` : undefined}
                />
                {errors[key] && (
                  <small className={styles.error} id={`roadmap-${key}-error`}>
                    {errors[key]}
                  </small>
                )}
              </label>
            ))}
            <label className={styles.field}>
              Flat type
              <select value={values.flatType} onChange={(e) => set('flatType', e.target.value)}>
                <option value="2-room-flexi">2-room Flexi</option>
                <option value="3-room">3-room</option>
                <option value="4-room-or-larger">4-room or larger</option>
              </select>
            </label>
            {field('price', 'Purchase price', 'Before grant.')}{' '}
            {field('marketValue', 'Assumed market value', 'Used for illustrative stamp duty.')}
          </div>
        </fieldset>

        {values.people.map((p, i) => {
          const startErrorKey = `people.${i}.startsOn`;
          return (
            <fieldset key={i}>
              <legend>
                {i === 0 ? '2' : '3'}. Applicant {i + 1} balances and monthly additions
              </legend>
              <div className={styles.fields}>
                <label className={styles.field} htmlFor={`person-${i}-startsOn`}>
                  Monthly additions begin
                  <input
                    id={`person-${i}-startsOn`}
                    type="month"
                    value={p.startsOn}
                    onChange={(e) => setPersonField(i, 'startsOn', e.target.value)}
                    aria-invalid={Boolean(errors[startErrorKey])}
                    aria-describedby={`person-${i}-startsOn-hint${errors[startErrorKey] ? ` person-${i}-startsOn-error` : ''}`}
                  />
                  <small id={`person-${i}-startsOn-hint`}>
                    When this applicant’s monthly cash and CPF additions begin.
                  </small>
                  {errors[startErrorKey] && (
                    <small className={styles.error} id={`person-${i}-startsOn-error`}>
                      {errors[startErrorKey]}
                    </small>
                  )}
                </label>

                {personMetricKeys.map((key) => {
                  const id = `person-${i}-${key}`;
                  const errorKey = `people.${i}.${key}`;
                  const hintId = `${id}-hint`;
                  const errorId = `${id}-error`;
                  const describedBy = errors[errorKey] ? `${hintId} ${errorId}` : hintId;
                  const inputControl = (
                    <input
                      id={id}
                      type="number"
                      min="0"
                      step="any"
                      value={p[key]}
                      onChange={(e) => setPersonField(i, key, e.target.value)}
                      aria-invalid={Boolean(errors[errorKey])}
                      aria-describedby={describedBy}
                    />
                  );
                  return (
                    <label className={styles.field} key={key} htmlFor={id}>
                      {personMetricLabels[key]}
                      {key === 'annualGrowth' ? (
                        inputControl
                      ) : (
                        <span className={styles.currencyInput}>
                          <span>S$</span>
                          {inputControl}
                        </span>
                      )}
                      <small id={hintId}>{personMetricHint(key)}</small>
                      {errors[errorKey] && (
                        <small className={styles.error} id={errorId}>
                          {errors[errorKey]}
                        </small>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}

        <fieldset>
          <legend>4. Payment approach</legend>
          <div className={styles.fields}>
            <label className={styles.field}>
              Financing plan
              <select value={values.plan} onChange={(e) => set('plan', e.target.value)}>
                <option value="dia">Deferred income assessment (DIA)</option>
                <option value="staggered">Staggered downpayment</option>
                <option value="standard">Ordinary payment schedule</option>
              </select>
              <small>Choose the payment path you want to illustrate.</small>
            </label>
            <label className={styles.field}>
              Lender assumption
              <select value={values.lender} onChange={(e) => set('lender', e.target.value)}>
                <option value="hdb">HDB loan</option>
                <option value="bank75">Bank loan · 75% LTV assumption</option>
                <option value="bank55">Bank loan · 55% LTV assumption</option>
              </select>
              <small>Bank cash minimums and option-fee credit are simplified estimates.</small>
            </label>
            {field('loan', 'Assumed loan amount', 'Enter a scenario amount; this is not an approval.')}{' '}
            {field('grant', 'Assumed grant', 'Automatic grant assessment is not modelled.')}{' '}
            {field('rate', 'Repayment rate (% p.a.)', 'Illustrative rate; not guaranteed.', 0, 'any')}{' '}
            {field('years', 'Loan tenure (years)', 'Assumption for repayment estimate.', 1, 1)}
            <label className={styles.field}>
              Funding order
              <select
                value={values.paymentOrder}
                onChange={(e) => set('paymentOrder', e.target.value)}
              >
                <option value="cpf-first">Use CPF first</option>
                <option value="cash-first">Use cash first</option>
              </select>
            </label>
            <label className={styles.field}>
              Monthly repayment from
              <select value={values.repayment} onChange={(e) => set('repayment', e.target.value)}>
                <option value="cpf-first">CPF first</option>
                <option value="cash-only">Cash only</option>
              </select>
            </label>
          </div>
          {values.plan === 'dia' && values.lender !== 'hdb' && (
            <p className={styles.policyHint}>
              For this bank-loan DIA scenario, the 2.5% signing payment is modelled as cash only.
              The assumed minimum cash at keys is {values.lender === 'bank75' ? '2.5%' : '7.5%'} of
              purchase price.
            </p>
          )}
        </fieldset>

        <details className={styles.advanced}>
          <summary>Advanced assumptions · fees and reserves</summary>
          <div className={styles.fields}>
            {field(
              'signingFees',
              'Other signing costs',
              'Costs due at signing, in addition to stamp duty.',
            )}{' '}
            {field('keyFees', 'Key collection fees', 'Other costs due at keys.')}{' '}
            {field('renovation', 'Renovation budget', 'Planned cash outlay at renovation start.')}{' '}
            {field(
              'emergencyCash',
              'Protected emergency cash',
              'Cash reserve to preserve outside the flat budget.',
            )}{' '}
            {field(
              'cpfReserve',
              'Protected CPF reserve',
              'CPF you do not want allocated to housing.',
            )}
          </div>
        </details>

        <div className={styles.actions}>
          <button type="button" className={styles.reset} onClick={reset}>
            Clear / reset example
          </button>
          <label className={styles.optin}>
            <input
              type="checkbox"
              checked={saveEnabled}
              onChange={(e) => handleSaveOptInChange(e.target.checked)}
            />
            Allow saving these assumptions on this device
          </label>
          <button type="button" className={styles.save} onClick={save} disabled={!saveEnabled}>
            Save scenario
          </button>
          <button type="button" className={styles.load} onClick={loadSaved}>
            Load saved scenario
          </button>
        </div>

        <p className={styles.storageNote} role="status" aria-live="polite">
          Saving is opt-in and stays in this browser’s local storage. No names are needed.
          Clear/reset and unchecking saving remove the saved scenario. {saveMessage}
        </p>
      </form>

      <section className={styles.results} aria-labelledby="roadmap-results">
        <div className={styles.resultHead}>
          <div>
            <span className={styles.kicker}>Your illustrative plan</span>
            <h2 id="roadmap-results" tabIndex={-1}>
              Funding timeline
            </h2>
          </div>
          <span className={styles.assumption}>Figures rounded to nearest dollar</span>
        </div>

        {!result ? (
          <p className={styles.error} role="status">
            Check highlighted assumptions to see the timeline.
          </p>
        ) : (
          <>
            <p className={styles.srOnly} role="status" aria-live="polite">
              Illustrative monthly repayment {money(result.monthlyPayment)}. Largest cash shortfall{' '}
              {money(result.maxShortfall)}. Lowest cash balance {money(result.lowestCash)} in{' '}
              {monthLabel(result.minimumCashMonth)}.
            </p>

            <div className={styles.metrics}>
              <div>
                <span>Estimated monthly repayment</span>
                <strong>{money(result.monthlyPayment)}</strong>
              </div>
              <div>
                <span>Total interest over term</span>
                <strong>{money(result.totalInterest)}</strong>
              </div>
              <div>
                <span>Largest cash shortfall</span>
                <strong>{money(result.maxShortfall)}</strong>
              </div>
              <div>
                <span>Total cash needed to preserve reserve</span>
                <strong>{money(result.maxReserveGap)}</strong>
              </div>
              <div>
                <span>Lowest cash balance · {monthLabel(result.minimumCashMonth)}</span>
                <strong>{money(result.lowestCash)}</strong>
              </div>
            </div>

            <p className={styles.explain}>
              {result.maxShortfall
                ? `${money(result.maxShortfall)} is the largest modelled cash shortfall.`
                : 'No cash shortfall appears in this scenario.'}{' '}
              {result.maxReserveGap
                ? `${money(result.maxReserveGap)} is the total cash needed to preserve the emergency cash reserve, including any shortfall; it is not an additional amount.`
                : 'The entered emergency cash reserve is covered in this scenario.'}{' '}
              Negative cash indicates an unfunded gap, not approved borrowing.
            </p>

            <div className={styles.purchaseSummary}>
              <h3>Upfront price and duty assumptions</h3>
              <dl>
                <div>
                  <dt>Booking option fee</dt>
                  <dd>{money(result.optionFee)}</dd>
                </div>
                <div>
                  <dt>Signing price payment</dt>
                  <dd>{money(result.signingPricePayment)}</dd>
                </div>
                <div>
                  <dt>Stamp duty estimate</dt>
                  <dd>{money(result.stampDuty)}</dd>
                </div>
                <div>
                  <dt>Initial cash allocation</dt>
                  <dd>{money(result.initialCash)}</dd>
                </div>
                <div>
                  <dt>Initial CPF allocation</dt>
                  <dd>{money(result.initialCpf)}</dd>
                </div>
              </dl>
              <p>
                The model credits the option fee once against the signing price payment. Confirm the
                actual amount and timing for your case.
              </p>
            </div>

            <div className={styles.timeline}>
              <h3>Milestones</h3>
              <p className={styles.explain}>
                Cash and CPF use are shown alongside price payments and fees. Grant and loan are
                listed separately as funding sources; renovation is a cash-only outlay.
              </p>
              {result.milestones.map((m) => (
                <article className={styles.milestone} key={m.id}>
                  <div className={styles.milestoneTop}>
                    <div>
                      <span>{monthLabel(m.month)}</span>
                      <h4>{m.label}</h4>
                    </div>
                    <strong>{m.shortfall ? `${money(m.shortfall)} gap` : 'Modelled'}</strong>
                  </div>
                  <dl>
                    <div>
                      <dt>Price payment</dt>
                      <dd>{money(m.pricePayment)}</dd>
                    </div>
                    <div>
                      <dt>Stamp duty</dt>
                      <dd>{money(m.stampDuty)}</dd>
                    </div>
                    <div>
                      <dt>Other fees</dt>
                      <dd>{money(m.fees - m.stampDuty)}</dd>
                    </div>
                    <div>
                      <dt>CPF used</dt>
                      <dd>{money(m.cpf)}</dd>
                    </div>
                    <div>
                      <dt>Cash used</dt>
                      <dd>{money(m.cash)}</dd>
                    </div>
                    <div>
                      <dt>Grant / loan</dt>
                      <dd>
                        {money(m.grant)} / {money(m.loan)}
                      </dd>
                    </div>
                    <div>
                      <dt>Cash at end of month</dt>
                      <dd>{money(m.cashAfter)}</dd>
                    </div>
                    <div>
                      <dt>CPF at end of month</dt>
                      <dd>{money(m.cpfAfter)}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>

            <section className={styles.chartSection} aria-labelledby="runway-heading">
              <h3 id="runway-heading">Cash and CPF runway</h3>
              <p>
                Monthly additions are applied at month end. CPF interest, salary contribution policy
                and statutory calculations are not modelled.
              </p>
              <figure className={styles.chart}>
                <div className={styles.chartScale}>
                  <span>High {money(runwayMax)}</span>
                  <span>Low {money(runwayMin)}</span>
                </div>
                <svg
                  viewBox="0 0 100 100"
                  role="img"
                  aria-labelledby="runway-title runway-desc"
                  preserveAspectRatio="none"
                >
                  <title id="runway-title">
                    Illustrative cash and CPF balance through the plan
                  </title>
                  <desc id="runway-desc">
                    Two lines show projected cash and CPF balances over {result.months.length}{' '}
                    months on the same scale. Select a month or open the data table for values.
                  </desc>
                  <line className={styles.zeroLine} x1="8" y1={zeroY} x2="96" y2={zeroY} />
                  <polyline className={styles.cashLine} points={points('cash')} />
                  <polyline className={styles.cpfLine} points={points('cpf')} />
                </svg>
                <figcaption>
                  <span>
                    <i className={styles.legendCash} />
                    Cash balance
                  </span>
                  <span>
                    <i className={styles.legendCpf} />
                    CPF balance
                  </span>
                  <span className={styles.axisEnds}>
                    {monthLabel(result.months[0].month)} —{' '}
                    {monthLabel(result.months[result.months.length - 1].month)}
                  </span>
                </figcaption>
              </figure>

              <label className={styles.monthSelect}>
                Selected month · {selected ? monthLabel(selected.month) : ''}
                <input
                  type="range"
                  min="0"
                  max={result.months.length - 1}
                  value={Math.min(selectedMonth, result.months.length - 1)}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  aria-label="Select month in cash and CPF runway"
                />
              </label>

              {selected && (
                <div className={styles.monthReadout} aria-live="polite">
                  <strong>{monthLabel(selected.month)}</strong>
                  <span>Cash {money(selected.cash)}</span>
                  <span>CPF {money(selected.cpf)}</span>
                  <span>Shortfall {money(selected.shortfall)}</span>
                  <span>
                    {selected.events.length
                      ? selected.events.join(' · ')
                      : 'No scheduled milestone'}
                  </span>
                </div>
              )}

              <details className={styles.dataDetails}>
                <summary>Monthly runway data table</summary>
                <div className={styles.tableWrap}>
                  <table>
                    <caption>
                      Monthly cash and CPF balances after payments and end-of-month additions
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Month</th>
                        <th scope="col">Cash</th>
                        <th scope="col">CPF</th>
                        <th scope="col">Cash payment</th>
                        <th scope="col">CPF payment</th>
                        <th scope="col">Shortfall</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.months.map((m) => (
                        <tr key={m.month}>
                          <th scope="row">{monthLabel(m.month)}</th>
                          <td>{money(m.cash)}</td>
                          <td>{money(m.cpf)}</td>
                          <td>{money(m.cashPayment)}</td>
                          <td>{money(m.cpfPayment)}</td>
                          <td>{money(m.shortfall)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </section>

            <section className={styles.loanSection}>
              <h3>Loan balance and cost</h3>
              <p>
                {money(result.totalRepaid)} total repayments over {values.years} years, including{' '}
                {money(result.totalInterest)} illustrative interest at {values.rate}% p.a.
              </p>
              <figure className={styles.chart}>
                <div className={styles.chartScale}>
                  <span>Start {money(result.loanSchedule[0]?.balance ?? 0)}</span>
                  <span>End {money(result.loanSchedule.at(-1)?.balance ?? 0)}</span>
                </div>
                <svg
                  viewBox="0 0 100 100"
                  role="img"
                  aria-labelledby="loan-title loan-desc"
                  preserveAspectRatio="none"
                >
                  <title id="loan-title">Illustrative loan balance by year</title>
                  <desc id="loan-desc">
                    The estimated loan balance falls from{' '}
                    {money(result.loanSchedule[0]?.balance ?? 0)} to{' '}
                    {money(result.loanSchedule.at(-1)?.balance ?? 0)} over the selected repayment
                    term. The year table contains exact values.
                  </desc>
                  <polyline className={styles.loanLine} points={loanPoints} />
                </svg>
                <figcaption>
                  <span>Start</span>
                  <span className={styles.axisEnds}>
                    Year {result.loanSchedule.at(-1)?.year ?? 0}
                  </span>
                </figcaption>
              </figure>

              <details className={styles.dataDetails}>
                <summary>Yearly loan data table</summary>
                <div className={styles.tableWrap}>
                  <table>
                    <caption>Estimated year-end loan balance</caption>
                    <thead>
                      <tr>
                        <th scope="col">Year</th>
                        <th scope="col">Balance</th>
                        <th scope="col">Interest</th>
                        <th scope="col">Principal repaid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.loanSchedule.map((y) => (
                        <tr key={y.year}>
                          <th scope="row">{y.year === 0 ? 'Start' : `Year ${y.year}`}</th>
                          <td>{money(y.balance)}</td>
                          <td>{money(y.interest)}</td>
                          <td>{money(y.principal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </section>

            <p>
              <a className={styles.jumpLink} href="#roadmap-assumptions">
                Edit assumptions ↑
              </a>
            </p>
            <p className={styles.caveat}>
              This forecast uses your assumptions and simplified payment rules. HDB or your bank
              decides eligibility and actual payment timing. Confirm stamp duty, fees, grants,
              usable CPF and loan terms with the relevant institutions.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
