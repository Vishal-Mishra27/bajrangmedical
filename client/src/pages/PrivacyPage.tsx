import { Link } from 'react-router-dom';
import { Container, Section, SectionHeading } from '../components/ui';
import { useDocumentMeta } from '../hooks';

export default function PrivacyPage() {
  useDocumentMeta('Privacy Policy', 'How this pharmacy website handles information and what it does not collect.');

  return (
    <Section>
      <Container className="max-w-3xl">
        <SectionHeading level={1} eyebrow="Legal" title="Privacy policy" />

        <div className="space-y-8 rounded-card border border-ink/10 bg-white p-6 sm:p-10 text-sm leading-relaxed text-ink/85">
          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">1. Scope</h2>
            <p className="mt-2">
              This website publishes statutory pharmacy disclosures and weekly medicine stock availability. It is an
              information service only: there are no customer accounts, shopping cart, payments or online medicine
              orders.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">2. Information we publish</h2>
            <p className="mt-2">
              We publish the shop’s contact details, licence and registration numbers, pharmacist details (including
              photos uploaded by the owner), opening hours, location link, and the current published stock list.
              Exact stock quantity is not shown publicly.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">3. Technical and admin data</h2>
            <p className="mt-2">
              The server may keep standard access logs and uses a signed, httpOnly session cookie plus a CSRF cookie
              solely to authenticate the shop administrator. Pharmacist photos are stored in the configured upload
              directory. No third-party advertising or analytics trackers are used on this site.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">4. When you call or message us</h2>
            <p className="mt-2">
              Links to telephone and WhatsApp open your own device’s apps. Any conversation you choose to have takes
              place through those services under their own privacy policies. Please do not send prescription or
              personal health details through the website.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">5. External links</h2>
            <p className="mt-2">
              Links to government portals and maps lead to third-party websites whose content and privacy practices
              we do not control.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">6. Contact</h2>
            <p className="mt-2">
              For questions about the information published here, use the phone number and email shown on the{' '}
              <Link
                to="/disclosure"
                className="inline-flex min-h-[44px] items-center font-semibold text-pine underline"
              >
                Disclosure
              </Link>{' '}
              page.
            </p>
          </section>
        </div>
      </Container>
    </Section>
  );
}
