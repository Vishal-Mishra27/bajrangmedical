import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Clock3,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { formatDate, telLink, whatsappLink } from '../api';
import { usePublicData } from '../components/Layout';
import HeroSearch from '../components/HeroSearch';
import { Container, DisclosureRow, Section, SectionHeading, Skeleton, primaryButton, secondaryButton } from '../components/ui';
import { useDocumentMeta } from '../hooks';
import { assetUrl } from '../config';

export default function HomePage() {
  const { profile, pharmacists, meta } = usePublicData();
  useDocumentMeta(
    `${profile?.name || 'Retail Pharmacy'} — Licence, Pharmacists & Weekly Stock`,
    'Licensed retail pharmacy in Uttar Pradesh. View mandatory licence disclosures, registered pharmacists and weekly medicine stock availability.',
  );

  return (
    <>
      <section className="bg-pine pb-16 pt-14 text-white lg:pb-24 lg:pt-20">
        <Container>
          <div className="max-w-3xl">
            <p className="flex items-center gap-2 text-sm font-semibold text-mint">
              <ShieldCheck className="h-4 w-4 text-brass" aria-hidden="true" />
              Licensed retail pharmacy · Uttar Pradesh
            </p>
            <h1 className="mt-4 font-heading text-2xl font-semibold tracking-tight lg:text-3xl">
              {profile?.name || 'Retail Pharmacy'}
            </h1>
            {profile?.tagline && <p className="mt-4 max-w-2xl text-lg text-mint">{profile.tagline}</p>}

            <HeroSearch updatedOn={meta?.updatedOn ?? null} />

            <div className="mt-7 flex flex-wrap gap-3">
              {profile?.phone && (
                <a href={telLink(profile.phone)} className={primaryButton}>
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Call us
                </a>
              )}
              {profile?.whatsapp && (
                <a
                  href={whatsappLink(profile.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-input border border-mint/60 px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white/10"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp
                </a>
              )}
              <Link
                to="/disclosure"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-input px-4 text-sm font-semibold text-mint hover:text-white"
              >
                View full disclosure
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <Section className="relative">
        <Container className="-mt-28 lg:-mt-40">
          <div className="rounded-card border border-ink/10 border-t-[3px] border-t-brass bg-white p-6 shadow-float sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">Licence summary</p>
                <h2 className="mt-1 font-heading text-xl font-semibold">Registration &amp; validity</h2>
              </div>
              <Link
                to="/disclosure"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-pine hover:underline"
              >
                Full disclosure
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <dl className="mt-5 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border-t border-ink/10 py-3">
                <dt className="text-sm text-ink/70">Form 20 no.</dt>
                <dd className="mt-1 font-heading text-xl font-semibold tabular text-ink">
                  {profile?.form20 || <Skeleton className="h-7 w-32" />}
                </dd>
              </div>
              <div className="border-t border-ink/10 py-3">
                <dt className="text-sm text-ink/70">Form 21 no.</dt>
                <dd className="mt-1 font-heading text-xl font-semibold tabular text-ink">
                  {profile?.form21 || <Skeleton className="h-7 w-32" />}
                </dd>
              </div>
              <div className="border-t border-ink/10 py-3">
                <dt className="text-sm text-ink/70">Licence valid till</dt>
                <dd className="mt-1 font-heading text-xl font-semibold tabular text-ink">
                  {profile?.licenceValidTill || <Skeleton className="h-7 w-32" />}
                </dd>
              </div>
              <div className="border-t border-ink/10 py-3">
                <dt className="text-sm text-ink/70">Licence holder</dt>
                <dd className="mt-1 font-heading text-lg font-semibold text-ink">
                  {profile?.licenceHolder || <Skeleton className="h-7 w-36" />}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-sm text-ink/70">
              Weekly stock last published:{' '}
              <span className="font-semibold text-ink">{formatDate(meta?.updatedOn)}</span>
              {meta?.itemCount ? ` · ${meta.itemCount} items listed` : ''}
            </p>
          </div>
        </Container>
      </Section>

      <Section className="bg-white">
        <Container>
          <SectionHeading
            eyebrow="Registered staff"
            title="Our pharmacists"
            description="Medicines are dispensed by registered pharmacists. Verification details are published on the Disclosure page."
          />
          <div className="grid gap-6 sm:grid-cols-2">
            {pharmacists.map((pharmacist) => (
              <article key={pharmacist.id} className="flex gap-5 rounded-card border border-ink/10 bg-paper p-5 sm:p-6">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-card border border-ink/10 bg-mint/60 sm:h-28 sm:w-28">
                  {pharmacist.photoUrl ? (
                    <img
                      src={assetUrl(pharmacist.photoUrl)}
                      alt={`Photo of ${pharmacist.name}`}
                      className="h-full w-full object-cover"
                      loading="lazy"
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
                <div className="min-w-0">
                  <h3 className="font-heading text-lg font-semibold text-ink">{pharmacist.name}</h3>
                  <dl className="mt-2 space-y-1 text-sm">
                    <div>
                      <dt className="inline text-ink/70">UPPC reg. no.: </dt>
                      <dd className="inline font-semibold tabular text-ink">{pharmacist.regNo || 'Not provided'}</dd>
                    </div>
                    <div>
                      <dt className="inline text-ink/70">Valid till: </dt>
                      <dd className="inline font-semibold tabular text-ink">{pharmacist.validTill || 'Not provided'}</dd>
                    </div>
                  </dl>
                </div>
              </article>
            ))}
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <SectionHeading eyebrow="Find us" title="Visit the pharmacy" />
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-card border border-ink/10 bg-white p-6 sm:p-8">
              <h3 className="font-heading text-lg font-semibold">Opening hours &amp; contact</h3>
              <dl className="mt-4">
                <DisclosureRow
                  label="Opening hours"
                  value={
                    profile?.hours ? (
                      <span className="inline-flex items-center gap-2">
                        <Clock3 className="h-4 w-4 text-pine" aria-hidden="true" />
                        {profile.hours}
                      </span>
                    ) : (
                      'Not provided'
                    )
                  }
                />
                <DisclosureRow
                  label="Phone"
                  value={
                    profile?.phone ? (
                      <a
                        href={telLink(profile.phone)}
                        className="inline-flex min-h-[44px] items-center gap-2 text-pine hover:underline"
                      >
                        <Phone className="h-4 w-4" aria-hidden="true" />
                        <span className="tabular">{profile.phone}</span>
                      </a>
                    ) : (
                      'Not provided'
                    )
                  }
                />
                <DisclosureRow
                  label="WhatsApp"
                  value={
                    profile?.whatsapp ? (
                      <a
                        href={whatsappLink(profile.whatsapp)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 text-pine hover:underline"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span className="tabular">{profile.whatsapp}</span>
                      </a>
                    ) : (
                      'Not provided'
                    )
                  }
                />
                <DisclosureRow
                  label="Email"
                  value={
                    profile?.email ? (
                      <a
                        href={`mailto:${profile.email}`}
                        className="inline-flex min-h-[44px] items-center gap-2 text-pine hover:underline"
                      >
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        {profile.email}
                      </a>
                    ) : (
                      'Not provided'
                    )
                  }
                />
                <DisclosureRow
                  label="Premises address"
                  value={
                    profile?.address ? (
                      <span className="inline-flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-pine" aria-hidden="true" />
                        <span>{profile.address}</span>
                      </span>
                    ) : (
                      'Not provided'
                    )
                  }
                />
              </dl>
              {profile?.mapUrl && (
                <a
                  href={profile.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-6 ${secondaryButton}`}
                >
                  Open in Google Maps
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>

            <div className="flex flex-col justify-between rounded-card border border-ink/10 bg-mint/40 p-6 sm:p-8">
              <div>
                <h3 className="font-heading text-lg font-semibold">How to check availability</h3>
                <ol className="mt-4 space-y-3 text-sm text-ink/85">
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pine text-xs font-semibold text-white">1</span>
                    <span>Search by brand or salt on the home page or Stock page.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pine text-xs font-semibold text-white">2</span>
                    <span>Confirm the strength, form and pack size match your prescription.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pine text-xs font-semibold text-white">3</span>
                    <span>Call us for final confirmation — stock is refreshed weekly, not in real time.</span>
                  </li>
                </ol>
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/stock" className={primaryButton}>
                  Browse full stock
                </Link>
                <Link to="/acts-rules" className={secondaryButton}>
                  Acts &amp; Rules
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
