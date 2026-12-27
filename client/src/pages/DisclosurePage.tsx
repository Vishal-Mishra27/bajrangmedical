import { Link } from 'react-router-dom';
import { ExternalLink, MapPin, Printer, ShieldCheck } from 'lucide-react';
import { telLink } from '../api';
import { OFFICIAL_LINKS, usePublicData } from '../components/Layout';
import { Container, DisclosureRow, Section, Skeleton, secondaryButton } from '../components/ui';
import { useDocumentMeta } from '../hooks';
import { assetUrl } from '../config';

export default function DisclosurePage() {
  const { profile, pharmacists } = usePublicData();
  useDocumentMeta(
    'Mandatory Disclosure — Licence & Pharmacists',
    'Form 20 and Form 21 licence numbers, validity, licence holder, registered pharmacists, premises address and statutory registrations.',
  );

  const print = () => window.print();

  return (
    <Section>
      <Container className="max-w-4xl">
        <div className="no-print mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">Statutory disclosure</p>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-ink">Licence &amp; registration details</h1>
            <p className="mt-2 max-w-2xl text-base text-ink/80">
              Published for customers and drug inspectors. Details are entered from the original licence and
              registration documents by the shop owner.
            </p>
          </div>
          <button type="button" onClick={print} className={secondaryButton}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print disclosure
          </button>
        </div>

        <article className="overflow-hidden rounded-card border border-ink/15 border-t-[3px] border-t-brass bg-white shadow-sm print:rounded-none print:border-0 print:shadow-none">
          <div className="border-b border-ink/10 bg-mint/40 px-6 py-6 sm:px-10">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-input border border-brass/70 bg-white">
                <ShieldCheck className="h-6 w-6 text-pine" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">Retail pharmacy disclosure</p>
                <h2 className="mt-1 font-heading text-xl font-semibold text-ink sm:text-2xl">
                  {profile?.name || <Skeleton className="h-8 w-64" />}
                </h2>
                {profile?.tagline && <p className="mt-1 text-sm text-ink/75">{profile.tagline}</p>}
              </div>
            </div>
          </div>

          <div className="px-6 py-6 sm:px-10 sm:py-8">
            <h3 className="font-heading text-lg font-semibold text-ink">1. Drug licence (Form 20 &amp; Form 21)</h3>
            <dl className="mt-3">
              <DisclosureRow
                label="Form 20 no."
                mono
                value={profile?.form20 || <Skeleton className="h-5 w-32" />}
              />
              <DisclosureRow
                label="Form 21 no."
                mono
                value={profile?.form21 || <Skeleton className="h-5 w-32" />}
              />
              <DisclosureRow
                label="Licence valid till (Form 20 & 21 validity)"
                mono
                value={profile?.licenceValidTill || <Skeleton className="h-5 w-32" />}
              />
              <DisclosureRow
                label="Licence holder"
                value={profile?.licenceHolder || <Skeleton className="h-5 w-40" />}
              />
            </dl>

            <h3 className="mt-10 font-heading text-lg font-semibold text-ink">2. Registered pharmacists</h3>
            <div className="mt-4 space-y-5">
              {pharmacists.map((pharmacist) => (
                <div
                  key={pharmacist.id}
                  className="flex flex-col gap-4 rounded-card border border-ink/10 bg-paper p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-card border border-ink/10 bg-mint/60">
                    {pharmacist.photoUrl ? (
                      <img
                        src={assetUrl(pharmacist.photoUrl)}
                        alt={`Photo of ${pharmacist.name}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center px-2 text-center text-xs text-ink/80">
                        <span className="font-heading text-xl font-semibold text-pine">
                          {pharmacist.name
                            .split(' ')
                            .slice(0, 2)
                            .map((part) => part[0])
                            .join('')}
                        </span>
                        <span className="mt-1">Photo not uploaded</span>
                      </div>
                    )}
                  </div>
                  <dl className="min-w-0 flex-1">
                    <DisclosureRow label="Pharmacist name" value={pharmacist.name} />
                    <DisclosureRow label="UPPC registration no." mono value={pharmacist.regNo} />
                    <DisclosureRow label="Registration valid till" mono value={pharmacist.validTill} />
                  </dl>
                </div>
              ))}
            </div>

            <h3 className="mt-10 font-heading text-lg font-semibold text-ink">3. Premises &amp; contact</h3>
            <dl className="mt-3">
              <DisclosureRow
                label="Full premises address"
                value={
                  profile?.address ? (
                    <span className="inline-flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-pine" aria-hidden="true" />
                      <span>{profile.address}</span>
                    </span>
                  ) : (
                    <Skeleton className="h-5 w-64" />
                  )
                }
              />
              <DisclosureRow
                label="Phone"
                value={
                  profile?.phone ? (
                    <a
                      href={telLink(profile.phone)}
                      className="inline-flex min-h-[44px] items-center tabular text-pine hover:underline"
                    >
                      {profile.phone}
                    </a>
                  ) : (
                    <Skeleton className="h-5 w-32" />
                  )
                }
              />
              <DisclosureRow label="WhatsApp" mono value={profile?.whatsapp || <Skeleton className="h-5 w-32" />} />
              <DisclosureRow label="Email" value={profile?.email || <Skeleton className="h-5 w-40" />} />
              <DisclosureRow label="Opening hours" value={profile?.hours || <Skeleton className="h-5 w-40" />} />
              <DisclosureRow
                label="Location on map"
                value={
                  profile?.mapUrl ? (
                    <a
                      href={profile.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-pine hover:underline no-print"
                    >
                      Open Google Maps
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  ) : (
                    'Not provided'
                  )
                }
              />
            </dl>

            <h3 className="mt-10 font-heading text-lg font-semibold text-ink">4. Other registrations (if applicable)</h3>
            <dl className="mt-3">
              <DisclosureRow label="GST number" mono value={profile?.gst} />
              <DisclosureRow label="Udyam registration" mono value={profile?.udyam} />
              <DisclosureRow label="FSSAI number" mono value={profile?.fssai} />
              <DisclosureRow label="FSSAI valid till" mono value={profile?.fssaiValidTill} />
            </dl>

            <h3 className="mt-10 font-heading text-lg font-semibold text-ink">5. Declaration</h3>
            <p className="mt-3 whitespace-pre-line rounded-input border border-ink/10 bg-paper p-5 text-sm leading-relaxed text-ink/85">
              {profile?.declaration || 'Not provided'}
            </p>
          </div>

          <div className="border-t border-ink/10 bg-mint/30 px-6 py-5 text-xs text-ink/75 sm:px-10">
            <p>
              Verify licence and registration details with the{' '}
              <a
                href={OFFICIAL_LINKS[0].url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center font-semibold text-pine underline no-print"
              >
                UPFSDA
              </a>{' '}
              or the concerned Drug Inspector. Requirements reported from circular FSDA/OC/2026-27/3208 should be
              confirmed against the original circular before launch.
            </p>
          </div>
        </article>

        <div className="no-print mt-8 flex flex-wrap gap-3">
          <Link to="/stock" className="inline-flex min-h-[44px] items-center rounded-input bg-pine px-5 text-sm font-semibold text-white hover:bg-ink">
            Check weekly stock
          </Link>
          <Link to="/acts-rules" className={secondaryButton}>
            Acts &amp; Rules
          </Link>
        </div>
      </Container>
    </Section>
  );
}
