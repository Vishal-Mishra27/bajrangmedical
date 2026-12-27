import { Link } from 'react-router-dom';
import { Container, Section, primaryButton, secondaryButton } from '../components/ui';
import { useDocumentMeta } from '../hooks';

export default function NotFoundPage() {
  useDocumentMeta('Page Not Found', 'The requested page could not be found on this pharmacy website.');

  return (
    <Section>
      <Container className="max-w-xl text-center">
        <p className="font-heading text-3xl font-semibold tabular text-pine">404</p>
        <h1 className="mt-3 font-heading text-2xl font-semibold text-ink">Page not found</h1>
        <p className="mt-3 text-base text-ink/80">
          The page you are looking for does not exist or has moved. You can browse the published stock or return to
          the home page.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className={primaryButton}>
            Go to home
          </Link>
          <Link to="/stock" className={secondaryButton}>
            Check stock
          </Link>
        </div>
      </Container>
    </Section>
  );
}
