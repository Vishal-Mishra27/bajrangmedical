import { ExternalLink, Info } from 'lucide-react';
import { OFFICIAL_LINKS } from '../components/Layout';
import { Container, Section, SectionHeading } from '../components/ui';
import { useDocumentMeta } from '../hooks';

const LEGAL_REFERENCES = [
  { title: 'Drugs and Cosmetics Act, 1940', detail: 'Primary central legislation for drugs, their import, manufacture, sale and distribution.' },
  { title: 'Drugs and Cosmetics Rules, 1945', detail: 'Rules under the Act, including licence forms such as Form 20 and Form 21 for retail pharmacies.' },
  { title: 'Pharmacy Act, 1948', detail: 'Governs registration of pharmacists and the Pharmacy Council of India / State Pharmacy Councils.' },
  { title: 'Drugs (Prices and Control) Order, 2013', detail: 'Price control and availability framework administered through NPPA.' },
  { title: 'UPFSDA direction (reported circular FSDA/OC/2026-27/3208)', detail: 'Reported effective 1 Nov 2026 regarding online disclosure by retail pharmacies in Uttar Pradesh.' },
] as const;

export default function ActsRulesPage() {
  useDocumentMeta(
    'Acts & Rules — Official Links',
    'Official regulatory portals and key Acts and Rules applicable to retail pharmacies in Uttar Pradesh.',
  );

  return (
    <Section>
      <Container className="max-w-4xl">
        <SectionHeading
          level={1}
          eyebrow="Legal framework"
          title="Acts, Rules & official portals"
          description="Links to official government sources covering retail pharmacy licensing, pharmacists, drug pricing and safe medicines."
        />

        <div className="rounded-card border border-brass/50 bg-callout p-5">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-pine" aria-hidden="true" />
            <p className="text-sm text-ink/90">
              These requirements are compiled from the reference site and published reports, not the original
              circular. Confirm the exact text of circular FSDA/OC/2026-27/3208 with the circular or your Drug
              Inspector before launch.
            </p>
          </div>
        </div>

        <h2 className="mt-10 font-heading text-xl font-semibold text-ink">Official portals</h2>
        <ul className="mt-4 divide-y divide-ink/10 overflow-hidden rounded-card border border-ink/10 bg-white">
          {OFFICIAL_LINKS.map((link) => (
            <li key={link.label} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <div>
                <p className="font-heading text-base font-semibold text-ink">{link.label}</p>
                <p className="text-sm text-ink/75">{link.note}</p>
              </div>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-pine hover:underline"
              >
                Visit official site
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">({link.label}, opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>

        <h2 className="mt-10 font-heading text-xl font-semibold text-ink">Key legislation</h2>
        <ul className="mt-4 space-y-3">
          {LEGAL_REFERENCES.map((item) => (
            <li key={item.title} className="rounded-card border border-ink/10 bg-white p-5">
              <p className="font-heading text-base font-semibold text-ink">{item.title}</p>
              <p className="mt-1 text-sm text-ink/80">{item.detail}</p>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
