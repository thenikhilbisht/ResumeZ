import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import ResumePreview from '../components/editor/ResumePreview';
import { SAMPLE_RESUME_DATA } from '../components/editor/sampleData';
import {
  Layout,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  ChevronRight,
} from 'lucide-react';

export default function TemplateGalleryPage() {
  const [selectedTemplate, setSelectedTemplate] = useState('modern');
  const [activeResumeData, setActiveResumeData] = useState(SAMPLE_RESUME_DATA);
  const [userResumes, setUserResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('sample');
  const [zoom, setZoom] = useState(0.8);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  // Load user resumes so they can preview their own content in any template
  useEffect(() => {
    let ignore = false;
    api.resumes
      .list()
      .then((data) => {
        if (!ignore && Array.isArray(data) && data.length > 0) {
          setUserResumes(data);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const handleResumeChange = (e) => {
    const val = e.target.value;
    setSelectedResumeId(val);
    if (val === 'sample') {
      setActiveResumeData({ ...SAMPLE_RESUME_DATA, template: selectedTemplate });
    } else {
      const found = userResumes.find((r) => String(r.id) === val);
      if (found) {
        setActiveResumeData({
          ...(found.resume_data || {}),
          template: selectedTemplate,
        });
      }
    }
  };

  const handleSelectTemplate = (tplId) => {
    setSelectedTemplate(tplId);
    setActiveResumeData((prev) => ({ ...prev, template: tplId }));
  };

  const handleUseTemplate = async () => {
    setCreating(true);
    try {
      if (selectedResumeId !== 'sample') {
        // Update existing resume with this template
        const found = userResumes.find((r) => String(r.id) === selectedResumeId);
        if (found) {
          const updatedData = { ...(found.resume_data || {}), template: selectedTemplate };
          await api.resumes.update(found.id, {
            title: found.title,
            target_job: found.target_job,
            resume_data: updatedData,
          });
          navigate(`/editor/${found.id}`);
          return;
        }
      }

      // Create new resume with this template
      const created = await api.resumes.create({
        title: `Resume (${selectedTemplate.charAt(0).toUpperCase() + selectedTemplate.slice(1)} Layout)`,
        target_job: 'Software Engineer',
        resume_data: { ...SAMPLE_RESUME_DATA, template: selectedTemplate },
      });
      navigate(`/editor/${created.id}`);
    } catch {
      navigate('/builder');
    } finally {
      setCreating(false);
    }
  };

  const templatesList = [
    {
      id: 'modern',
      name: 'Modern Red-Noir',
      category: 'Tech & Engineering',
      atsScore: '98/100',
      description:
        'Crisp dark red accent borders, structured contact chips, and high-readability typography designed for technology and modern startups.',
      bestFor: 'Software Engineers, Product Managers, Data Scientists',
      features: ['Accent header bar', 'Dual-column skills', 'Metrics callout'],
    },
    {
      id: 'classic',
      name: 'Classic Corporate',
      category: 'Traditional & Formal',
      atsScore: '99/100',
      description:
        'Single-column traditional layout with elegant serif accents. Ideal for conservative corporate environments, law, banking, and government.',
      bestFor: 'Finance, Banking, Legal, Enterprise Management',
      features: ['Single-column ATS standard', 'Formal typography', 'Compact spacing'],
    },
    {
      id: 'minimal',
      name: 'Minimalist Clean',
      category: 'Creative & Modern',
      atsScore: '96/100',
      description:
        'Generous whitespace, refined hairline dividers, and understated typography focusing entirely on readability and content clarity.',
      bestFor: 'Designers, Architects, Operations, Consultants',
      features: ['Airy whitespace', 'Subtle dividers', 'Distraction-free layout'],
    },
    {
      id: 'executive',
      name: 'Executive Strategic',
      category: 'Leadership & Director',
      atsScore: '97/100',
      description:
        'Distinguished executive presentation with leadership summary, strategic initiative highlights, and governance credentials.',
      bestFor: 'VP / Directors, C-Level, Senior Managers, Staff Principals',
      features: ['Executive profile box', 'Initiatives breakdown', 'Credentials banner'],
    },
    {
      id: 'technical',
      name: 'Technical Architecture',
      category: 'Deep Tech & DevOps',
      atsScore: '98/100',
      description:
        'High-density engineering format with prominent technical skills matrix, production systems, and command-line aesthetics.',
      bestFor: 'SRE / DevOps, Cloud Architects, Backend Engineers',
      features: ['Tech stack matrix', 'Repository links', 'Dense system history'],
    },
  ];

  return (
    <div className="template-gallery-page">
      <div className="template-gallery-container">
        {/* Top Header */}
        <div className="gallery-header">
          <div className="tools-badge-chip">
            <Layout size={14} className="badge-sparkle-icon" />
            <span>Recruiter-Approved Design System</span>
          </div>
          <h1>Resume &amp; CV Template Gallery</h1>
          <p>
            Choose from 5 verified, ATS-compliant templates. Switch layouts seamlessly anytime
            without losing any resume data.
          </p>
        </div>

        {/* Gallery Workspace Layout: Left Sidebar + Right Live Preview */}
        <div className="gallery-workspace">
          {/* Left Column: Template Cards List */}
          <div className="gallery-templates-col">
            <div className="preview-data-switch">
              <label htmlFor="preview-data-select">Preview With Data:</label>
              <select
                id="preview-data-select"
                className="form-select select-sm"
                value={selectedResumeId}
                onChange={handleResumeChange}
              >
                <option value="sample">Sample Verified Candidate (Alex Morgan)</option>
                {userResumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    My Resume: {r.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="template-cards-list">
              {templatesList.map((tpl) => {
                const isSelected = selectedTemplate === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    className={`gallery-template-card ${isSelected ? 'active' : ''}`}
                    onClick={() => handleSelectTemplate(tpl.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSelectTemplate(tpl.id);
                    }}
                  >
                    <div className="card-top-row">
                      <span className="tpl-name">{tpl.name}</span>
                      <span className="ats-badge">ATS {tpl.atsScore}</span>
                    </div>

                    <p className="tpl-desc">{tpl.description}</p>
                    <span className="best-for-text">
                      <strong>Best For:</strong> {tpl.bestFor}
                    </span>

                    <div className="features-chips-row">
                      {tpl.features.map((f, i) => (
                        <span key={i} className="chip">
                          {f}
                        </span>
                      ))}
                    </div>

                    <div className="card-bottom-action">
                      <span className="select-action">
                        {isSelected ? 'Currently Previewing' : 'Click to Preview'}
                      </span>
                      <ChevronRight size={16} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Live Interactive Preview */}
          <div className="gallery-preview-col">
            <div className="preview-top-controls">
              <div className="active-tpl-info">
                <span className="current-label">Active Preview:</span>
                <span className="current-name">
                  {templatesList.find((t) => t.id === selectedTemplate)?.name}
                </span>
              </div>

              <div className="zoom-controls">
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}
                  title="Zoom Out"
                >
                  <ZoomOut size={14} />
                </button>
                <span className="zoom-indicator">{Math.round(zoom * 100)}%</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setZoom((z) => Math.min(1.2, z + 0.1))}
                  title="Zoom In"
                >
                  <ZoomIn size={14} />
                </button>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleUseTemplate}
                disabled={creating}
              >
                {creating ? (
                  <span>Loading...</span>
                ) : (
                  <>
                    <span>Use this Template</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </div>

            {/* Rendered Live Sheet */}
            <div className="live-preview-window">
              <ResumePreview
                resumeData={activeResumeData}
                template={selectedTemplate}
                zoom={zoom}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
