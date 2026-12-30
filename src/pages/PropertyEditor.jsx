// Add / edit a listing with the shared listing form (same as the dashboard).
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Topbar from '../components/Topbar';
import { listings } from '../lib/api';
import ListingForm from '../listing-form/ListingForm';

export default function PropertyEditor() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  return (
    <>
      <Topbar title={id ? 'Edit property' : 'Add property'} subtitle="Same form as owners, agents and builders use" />
      <div className="mx-auto max-w-5xl p-4 sm:p-8">
        <Link to="/properties" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> All properties
        </Link>
        <ListingForm
          adapter={listings.adapter}
          mode="admin"
          id={id}
          step={params.get('step') || 0}
          setStep={(s) => setParams((p) => { p.set('step', String(s)); return p; }, { replace: true })}
          onCreated={(newId, step) => navigate(`/properties/${newId}?step=${step}`, { replace: true })}
        />
      </div>
    </>
  );
}
