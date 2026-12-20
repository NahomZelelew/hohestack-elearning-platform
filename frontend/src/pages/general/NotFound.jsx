import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/ui';

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div className="animate-fade-up">
        <p className="font-display text-7xl font-semibold text-lime">404</p>
        <h1 className="mt-4 text-2xl font-semibold">Page not found</h1>
        <Link to="/" className="mt-8 inline-block"><Button>Back home</Button></Link>
      </div>
    </div>
  );
}
