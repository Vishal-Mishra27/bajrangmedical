import { Link } from 'react-router-dom';
import { Container, Section, SectionHeading } from '../components/ui';
import { useDocumentMeta } from '../hooks';

export default function TermsPage() {
  useDocumentMeta('Terms of Use', 'Terms for using the pharmacy disclosure and weekly stock information.');

  return (
    <Section>
      <Container className="max-w-3xl">
        <SectionHeading level={1} eyebrow="Legal" title="Terms of use" />

        <div className="space-y-8 rounded-card border border-ink/10 bg-white p-6 sm:p-10 text-sm leading-relaxed text-ink/85">
          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">1. Information only</h2>
            <p className="mt-2">
              This website provides mandatory disclosure details and a weekly snapshot of medicine availability. It
              is not an offer to sell, and it does not provide medical advice, diagnosis or treatment.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">2. No online ordering or payment</h2>
            <p className="mt-2">
              Medicines are dispensed in person at the pharmacy. There is no cart, online payment, delivery tracking
              or customer account on this site.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">3. Stock accuracy</h2>
            <p className="mt-2">
              Stock is normally updated once a week (default update day: Sunday) and the publication date is shown
              on the{' '}
              <Link to="/stock" className="inline-flex min-h-[44px] items-center font-semibold text-pine underline">
                Stock
              </Link>{' '}
              page. Availability may change between updates. Please call the pharmacy to confirm a specific brand,
              strength, form and pack before travelling.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">4. Prescriptions</h2>
            <p className="mt-2">
              Prescription medicines require a valid prescription from a registered medical practitioner. Do not use
              information on this site to self-prescribe.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">5. Third-party links</h2>
            <p className="mt-2">
              Links to official portals and maps are provided for convenience. We are not responsible for their
              availability or content.
            </p>
          </section>
        </div>
      </Container>
    </Section>
  );
}
