import { AlertTriangle, CheckCircle2, Pill } from 'lucide-react';
import { Container, Section, SectionHeading } from '../components/ui';
import { useDocumentMeta } from '../hooks';

const SAFETY_NOTES = [
  {
    title: 'Buy from a licensed pharmacy',
    body: 'Check that the pharmacy displays its Form 20 and Form 21 licence numbers and the names of registered pharmacists.',
  },
  {
    title: 'Do not self-medicate with prescription drugs',
    body: 'Take prescription-only medicines only on a registered medical practitioner’s prescription and follow the dose and duration exactly.',
  },
  {
    title: 'Check the pack before taking any medicine',
    body: 'Verify the brand, salt/composition, strength, batch, manufacturing date and expiry date. Do not use damaged or tampered packaging.',
  },
  {
    title: 'Complete the course as directed',
    body: 'Do not stop antibiotics or other courses early on your own, and never share your medicines with another person.',
  },
  {
    title: 'Store medicines safely',
    body: 'Follow the storage instructions on the label, keep medicines away from direct heat, moisture and sunlight, and out of reach of children.',
  },
  {
    title: 'Ask about interactions and side effects',
    body: 'Tell your pharmacist about other medicines, supplements or allergies you have. Ask what to do if you miss a dose or feel unwell.',
  },
  {
    title: 'Dispose of expired medicines responsibly',
    body: 'Do not flush medicines into drains or throw them in household waste. Ask your pharmacist or local authority about safe disposal.',
  },
  {
    title: 'Report suspect or spurious medicines',
    body: 'If a product looks counterfeit, is mislabeled or causes an unexpected reaction, contact the state drug authority or a Drug Inspector.',
  },
] as const;

export default function AwarenessPage() {
  useDocumentMeta(
    'Public Awareness — Safe Medicine Use',
    'Practical notes on buying, checking, storing and using medicines safely, and reporting suspect products.',
  );

  return (
    <Section>
      <Container className="max-w-4xl">
        <SectionHeading
          level={1}
          eyebrow="Public awareness"
          title="Safe medicine use"
          description="Simple habits that help protect you and your family. For advice about a specific condition, consult a doctor or a registered pharmacist."
        />

        <div className="grid gap-4 sm:grid-cols-2">
          {SAFETY_NOTES.map((note, index) => (
            <article key={note.title} className="rounded-card border border-ink/10 bg-white p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-input bg-mint text-pine">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="font-heading text-base font-semibold text-ink">
                  <span className="tabular text-pine">{String(index + 1).padStart(2, '0')}. </span>
                  {note.title}
                </h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink/80">{note.body}</p>
            </article>
          ))}
        </div>

        <div className="mt-8 rounded-card border border-brass/50 bg-callout p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-pine" aria-hidden="true" />
            <div>
              <h2 className="font-heading text-base font-semibold text-ink">Important</h2>
              <p className="mt-1 text-sm text-ink/85">
                This page is general information, not medical advice or a substitute for a prescription. In an
                emergency, contact a doctor or local emergency services immediately.
              </p>
              <p className="mt-3 flex items-start gap-2 text-sm text-ink/75">
                <Pill className="mt-0.5 h-4 w-4 shrink-0 text-pine" aria-hidden="true" />
                Stock shown on this website is a weekly snapshot. Exact quantity is not published online; call the
                pharmacy to confirm availability.
              </p>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
