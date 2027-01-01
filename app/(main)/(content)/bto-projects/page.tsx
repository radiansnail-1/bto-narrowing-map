import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { formatDate, waitingText } from '@/components/panel/format';
import { btoProjects } from '@/data/bto-projects';
import { DATA_CHECKED_DATE } from '@/data/sources';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Singapore BTO Projects',
  description: `Browse ${btoProjects.length} launched and officially announced Singapore BTO records with published prices, waiting times, location context, nearby amenities, and HDB source links.`,
  alternates: { canonical: '/bto-projects' },
  openGraph: {
    title: 'Singapore BTO Projects | Where To BTO',
    description: 'A source-linked directory of launched and officially announced BTO projects in Singapore.',
    url: '/bto-projects',
  },
};

const GROUPS = [
  { key: 'launched', title: 'Launched projects', description: 'Projects with a published BTO sales exercise.' },
  { key: 'announced_upcoming', title: 'Upcoming projects', description: 'Supply announced by HDB; some project-level facts are not published yet.' },
  { key: 'planned', title: 'Planned projects', description: 'Future projects announced without a confirmed sales exercise.' },
] as const;

export default function ProjectsPage() {
  return (
    <>
      <JsonLd value={{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Singapore BTO projects',
        numberOfItems: btoProjects.length,
        itemListElement: btoProjects.map((project, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: project.name,
          url: absoluteUrl(`/bto-projects/${project.id}`),
        })),
      }} />
      <main className="content-main">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Map</Link><span>/</span><span>Projects</span></nav>
        <section className="content-hero">
          <h1>Singapore BTO projects</h1>
          <p>Browse {btoProjects.length} launched and officially announced project records. Every page separates published facts from information HDB has not released yet.</p>
          <div className="hero-actions">
            <Link className="primary-link" href="/">Narrow projects on the map</Link>
            <Link className="secondary-link" href="/guides/how-to-choose-a-bto-location">Read the location checklist</Link>
            <Link className="secondary-link" href="/tools">Choose a BTO calculator</Link>
          </div>
          <p className="data-line">Snapshot audited {formatDate(DATA_CHECKED_DATE)} · HDB source links on every project page</p>
        </section>

        <section className="content-callout" aria-labelledby="november-launch-records">
          <h2 id="november-launch-records">November 2026 launch records</h2>
          <p>These seven projects were launched in November 2026. Applications for that exercise have closed. Open a record to compare its published facts and remaining unknowns; inclusion here does not mean flats are available to apply for today.</p>
          <nav className="hero-actions" aria-label="November 2026 project records">
            {btoProjects.filter((project) => project.launchStatus === 'launched' && project.launchExercise === 'November 2026 BTO').map((project) => <Link className="secondary-link" key={project.id} href={`/bto-projects/${project.id}`}>{project.name}</Link>)}
          </nav>
          <p><a href="https://www.hdb.gov.sg/hdb-pulse/news/2026/hdb-launches-7964-flats-across-seven-projects-in-nov-2026-bto-sales-exercise">Read HDB’s 4 November launch announcement</a> · <Link href="/guides/november-2026-bto-hfe-checklist">Check the historical dates and HFE next steps</Link></p>
          <p className="data-line">Navigation checked 16 December 2026. Each project keeps its own fact-check date; this does not re-audit the full snapshot.</p>
        </section>

        <section className="content-section" aria-labelledby="keat-hong-grange-sources">
          <h2 id="keat-hong-grange-sources">Looking for Keat Hong Grange?</h2>
          <p>Keat Hong Grange is outside this directory’s current mapped records. For its location and block arrangement, open <a href="https://file.go.gov.sg/hdb-keathonggrange.pdf#page=4">HDB’s Keat Hong Grange welcome booklet, page 4</a>. The site plan places the development between Choa Chu Kang Avenue 7, Choa Chu Kang Grove and Keat Hong Link.</p>
          <p>A site plan shows how blocks sit within the development; it is not your individual flat’s floor plan. For example, first match your block on the site plan, then check the block, storey and unit number on your own HDB flat documents before using a layout for renovation planning. A virtual tour is not a substitute for that check.</p>
          <p>For your flat’s building progress and key-collection appointment, follow <a href="https://www.hdb.gov.sg/buying-a-flat/bto-sbf-and-open-booking-of-flats/process-for-buying-a-new-flat/key-collection">HDB’s key-collection guidance</a> to MyHDB Page. The booklet does not confirm that your block is complete or that you can collect keys. Use the <Link href="/guides/bto-key-collection-preparation">key-collection checklist</Link> once you have your own notice.</p>
          <p className="data-line">Sources checked 28 December 2026. HDB’s <a href="https://www.mynicehome.gov.sg/get-settled-in/roadshows/">MyNiceHome roadshows page</a> links this booklet. This source check does not re-audit the map snapshot.</p>
        </section>


        <section className="content-section" aria-labelledby="yio-chu-kang-beacon-sources">
          <h2 id="yio-chu-kang-beacon-sources">Looking for Yio Chu Kang Beacon?</h2>
          <p>Yio Chu Kang Beacon is outside this directory’s current mapped records. For HDB’s official interior source, open <a href="https://assets.hdb.gov.sg/community/yiochukang_beacon/index.html">HDB’s Yio Chu Kang Beacon virtual tour</a>. It shows completed units with full Optional Component Scheme items for illustration; HDB says the layouts may not reflect your actual unit.</p>
          <p>Use the tour to understand the example flat types and finishes, not to infer your block, unit layout, completion status or key-collection date. For your own flat’s building progress and appointment, use <a href="https://www.hdb.gov.sg/buying-a-flat/bto-sbf-and-open-booking-of-flats/process-for-buying-a-new-flat/key-collection">HDB’s key-collection guidance</a> and your MyHDB Page. Match an individual block, storey and unit to your own HDB documents before renovation planning.</p>
          <p className="data-line">Source checked 1 January 2027. This source check does not re-audit the map snapshot.</p>
        </section>

        {GROUPS.map((group) => {
          const projects = btoProjects.filter((project) => project.launchStatus === group.key);
          if (projects.length === 0) return null;
          return (
            <section className="content-section" key={group.key}>
              <div className="section-heading"><div><h2>{group.title}</h2><p>{group.description}</p></div><span>{projects.length}</span></div>
              <div className="project-directory-grid">
                {projects.map((project) => (
                  <article className="directory-card" key={project.id}>
                    <div className="directory-card-top"><span>{project.town ?? project.region}</span><span className={`status-pill status-${project.launchStatus}`}>{project.launchStatus === 'launched' ? 'Launched' : project.launchStatus === 'planned' ? 'Planned' : 'Upcoming'}</span></div>
                    <h3><Link href={`/bto-projects/${project.id}`}>{project.name}</Link></h3>
                    <p>{project.launchLabel}</p>
                    <dl className="compact-facts">
                      <div><dt>Classification</dt><dd>{project.classification ?? 'Not published yet'}</dd></div>
                      <div><dt>Waiting time</dt><dd>{waitingText(project)}</dd></div>
                      <div><dt>Flat types</dt><dd>{project.flatTypes.length ? project.flatTypes.map((flat) => flat.type).join(', ') : 'Not published yet'}</dd></div>
                    </dl>
                    <Link className="card-link" href={`/bto-projects/${project.id}`}>View published project facts <span aria-hidden="true">→</span></Link>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </main>
    </>
  );
}
