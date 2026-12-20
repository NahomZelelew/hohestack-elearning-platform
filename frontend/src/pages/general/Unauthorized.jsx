import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/ui';
import { useAuth } from '../../context/AuthContext';
import { roleHome } from '../../lib/roles';

export default function Unauthorized() {
  const { user } = useAuth();
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div className="animate-fade-up">
        <p className="font-display text-7xl font-semibold text-lime">403</p>
        <h1 className="mt-4 text-2xl font-semibold">You don't have access to that page</h1>
        <p className="mt-2 text-white/55">Your account role doesn't allow it.</p>
        <Link to={roleHome(user?.role)} className="mt-8 inline-block"><Button>Go to my dashboard</Button></Link>
      </div>
    </div>
  );
}
