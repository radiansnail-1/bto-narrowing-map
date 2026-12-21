import type { Metadata } from 'next';
import Link from 'next/link';
import BtoRoadmap from '@/components/BtoRoadmap';
import { JsonLd } from '@/components/JsonLd';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'BTO Funding Roadmap — Cash, CPF and Payment Dates',
  description:
    'Plan BTO booking, lease signing, keys and renovation month by month. Compare assumed cash and CPF savings with payments, reserves and loan repayments.',
  alternates: { canonical: '/tools/bto-roadmap' },
  openGraph: {
    title: 'BTO Funding Roadmap | Where To BTO',
    description: 'See when your BTO plan needs cash, CPF and an assumed loan.',
    url: '/tools/bto-roadmap',
  },
};

const booking =
  'https://www.hdb.gov.sg/buying-a-flat/bto-sbf-and-open-booking-of-flats/process-for-buying-a-new-flat/booking-of-flat';
const lease =
  'https://www.hdb.gov.sg/buying-a-flat/bto-sbf-and-open-booking-of-flats/process-for-buying-a-new-flat/sign-agreement-for-lease';
const credit =
  'https://www.hdb.gov.sg/buying-a-flat/financial-planning-for-a-flat-purchase/credit-to-finance-a-flat-purchase';

export default function BtoRoadmapPage() {
  return (
    <main className="content-main">
      <JsonLd
        value={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Where To BTO Funding Roadmap',
          url: absoluteUrl('/tools/bto-roadmap'),
          description: metadata.description,
          applicationCategory: 'FinanceApplication',
          operatingSystem: 'Any',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'SGD' },
        }}
      />

      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Map</Link>
        <span>/</span>
        <span>Funding roadmap</span>
      </nav>

      <header className="content-hero">
        <h1>BTO funding roadmap</h1>
        <p>See when you need the money, from booking to moving in.</p>
      </header>

      <aside className="content-callout">
        <p>
          Prefilled amounts and dates are a fictional example. Use your usable cash/CPF savings and
          the payment schedule in your HDB or bank documents. This models an{' '}
          <strong>uncompleted 99-year BTO flat</strong>; grants, loans and completion dates remain
          assumptions. It does not assess eligibility or approval.
        </p>
      </aside>

      <BtoRoadmap />

      <section className="content-callout">
        <h2>Which payment schedule applies?</h2>
        <p>
          For the current HDB-loan scenario (BTO applications from October 2024), the ordinary
          payment is 10% at lease signing; eligible buyers using staggered downpayment pay 5%.
          Eligible young couples using the enhanced DIA arrangement pay 2.5%. The rest of the price,
          less the loan, grant and amounts already paid, is due at keys. These choices do not
          establish your entitlement to a scheme.{' '}
          <a href={lease}>HDB payment schedules and eligibility</a>.
        </p>
        <p>
          For a bank loan at 75% loan-to-value, ordinary and staggered signing payments are 20% and
          10%, with at least 5% of the price in cash. The 55% loan-to-value scenario has a 10% cash
          minimum and a larger balance at keys. Under DIA with a bank loan, the 2.5% signing payment
          is cash only; another minimum 2.5% (75% loan) or 7.5% (55% loan) is payable in cash at
          keys. <a href={lease}>HDB’s bank-loan payment tables</a>. Age, tenure, existing loans and
          underwriting can lower the available loan. <a href={credit}>HDB financing overview</a> and{' '}
          <a href="https://www.mas.gov.sg/publications/macroprudential-policies-in-singapore">
            MAS housing-loan limits
          </a>
          .
        </p>
        <p>
          From the July 2025 sales exercise, the DIA study/NS condition can be met by one partner;
          earlier cohorts differ. HDB also checks age, first-timer and household conditions. Earlier
          HDB-loan cohorts, completed flats, short leases, Community Care Apartments and resale
          purchases need their own payment plan. <a href={booking}>Check HDB’s DIA conditions</a>.
        </p>
      </section>

      <section className="content-callout">
        <h2>How to read the projection</h2>
        <p>
          The option fee is paid in cash at booking: S$500 for 2-room Flexi, S$1,000 for 3-room and
          S$2,000 for larger flats. This plan credits it once against the signing downpayment. Your
          actual CPF use may result in an HDB option-fee refund; that refund is not forecast here.{' '}
          <a href={booking}>HDB booking payments</a>.
        </p>
        <p>
          Buyer’s Stamp Duty uses the higher of your entered price and market value, with the
          residential rates effective from 15 February 2023. The model pays it at signing, with the
          selected CPF/cash preference. Enter additional signing and key fees separately; these fees
          and renovation are conservatively paid in cash. Additional Buyer’s Stamp Duty, resale
          levy, insurance, taxes, CPF refunds and other household spending are excluded.{' '}
          <a href="https://www.iras.gov.sg/taxes/stamp-duty/for-property/buying-or-acquiring-property/buyer%27s-stamp-duty-%28bsd%29">
            IRAS Buyer’s Stamp Duty rates
          </a>{' '}
          and <a href={lease}>HDB signing costs</a>.
        </p>
        <p>
          Each applicant’s monthly inputs are amounts actually set aside after expenses, rather than
          gross salary. Include only CPF you expect to be usable for this purchase. Contributions
          arrive at the end of each month, after that month’s payments; a later start month can
          represent starting work. Optional annual growth is your assumption, applied every 12
          months after that start. No salary assessment, statutory CPF allocation, CPF interest,
          investment return or bonus is calculated. Use the{' '}
          <a href="https://www.cpf.gov.sg/employer/tools-and-services/calculators/cpf-contribution-allocation-calculator">
            CPF Board’s contribution allocation calculator
          </a>{' '}
          to check your own expected contributions.
        </p>
        <p>
          The entered grant is applied once at keys and defaults to zero. If your grant is available
          earlier, follow your own HDB payment plan; earlier grant use is not modelled here. The
          entered loan is drawn at keys and remains an assumption even when it fits the displayed
          price cap. HFE, age, lease, income, existing debts and lender checks determine the actual
          figures. With an HDB loan, each buyer may retain up to S$20,000 in OA; the household
          reserve here does not check how it is distributed between applicants.{' '}
          <a href="https://www.hdb.gov.sg/buying-a-flat/flat-grant-and-loan-eligibility/housing-loan/housing-loan-from-hdb">
            HDB loan and CPF-use conditions
          </a>
          .
        </p>
        <p>
          Repayments begin in the month after the entered key date for this illustration.
          Monthly-rest interest stays at the entered rate throughout; your lender’s first instalment
          date and future rates can differ. A negative projected cash balance is an unfunded gap,
          not an approved credit facility. The savings chart runs through at least the first year
          after keys, while the repayment chart covers the full loan. Sources reviewed 18 October
          2026; project-data audit dates remain separate.
        </p>
      </section>

      <p>
        <Link className="secondary-link" href="/guides/cpf-oa-reserve-for-bto">
          Decide how much CPF OA to retain →
        </Link>{' '}
        <Link className="secondary-link" href="/tools/dia-calculator">
          Explore a DIA loan-ceiling illustration →
        </Link>{' '}
        <Link className="secondary-link" href="/">
          Compare BTO locations →
        </Link>
      </p>
    </main>
  );
}
