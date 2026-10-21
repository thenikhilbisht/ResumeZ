import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';

export default function BuilderLauncher() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('Opening your resume...');

  useEffect(() => {
    let ignore = false;

    async function launchEditor() {
      try {
        const resumes = await api.resumes.list();

        if (ignore) return;

        if (Array.isArray(resumes) && resumes.length > 0) {
          // Open most recent resume
          navigate(`/editor/${resumes[0].id}`, { replace: true });
        } else {
          setStatus('Creating your first resume...');
          const created = await api.resumes.create({
            title: 'My Professional Resume',
            target_job: null,
            resume_data: {},
          });
          if (ignore) return;
          navigate(`/editor/${created.id}`, { replace: true });
        }
      } catch (err) {
        console.error('Failed to launch resume editor:', err);
        if (!ignore) {
          navigate('/dashboard', { replace: true });
        }
      }
    }

    launchEditor();

    return () => {
      ignore = true;
    };
  }, [navigate]);

  return (
    <div className="editor-loading-screen">
      <div className="spinner" />
      <p>{status}</p>
    </div>
  );
}
