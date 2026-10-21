import { Mail, Phone, MapPin, Globe } from 'lucide-react';

function LinkedinIcon({ size = 12, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function GithubIcon({ size = 12, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

export default function ModernTemplate({ resumeData }) {
  const {
    personal = {},
    summary = '',
    experience = [],
    education = [],
    skills = [],
    projects = [],
  } = resumeData || {};

  const hasPersonal = personal.fullName || personal.email || personal.headline;
  const hasContact =
    personal.email ||
    personal.phone ||
    personal.location ||
    personal.website ||
    personal.linkedin ||
    personal.github;

  return (
    <div className="resume-sheet modern-template" id="resume-print-area">
      {/* Header */}
      <header className="resume-header modern-header">
        <h1 className="resume-name">{personal.fullName || 'Your Full Name'}</h1>
        {personal.headline && (
          <p className="resume-headline">{personal.headline}</p>
        )}

        {hasContact && (
          <div className="resume-contact-row">
            {personal.email && (
              <span className="contact-item">
                <Mail size={12} className="contact-icon" />
                <a href={`mailto:${personal.email}`}>{personal.email}</a>
              </span>
            )}
            {personal.phone && (
              <span className="contact-item">
                <Phone size={12} className="contact-icon" />
                <span>{personal.phone}</span>
              </span>
            )}
            {personal.location && (
              <span className="contact-item">
                <MapPin size={12} className="contact-icon" />
                <span>{personal.location}</span>
              </span>
            )}
            {personal.website && (
              <span className="contact-item">
                <Globe size={12} className="contact-icon" />
                <a href={personal.website} target="_blank" rel="noreferrer">
                  {personal.website.replace(/^https?:\/\//, '')}
                </a>
              </span>
            )}
            {personal.linkedin && (
              <span className="contact-item">
                <LinkedinIcon size={12} className="contact-icon" />
                <a
                  href={
                    personal.linkedin.startsWith('http')
                      ? personal.linkedin
                      : `https://${personal.linkedin}`
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {personal.linkedin.replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//, 'in/')}
                </a>
              </span>
            )}
            {personal.github && (
              <span className="contact-item">
                <GithubIcon size={12} className="contact-icon" />
                <a
                  href={
                    personal.github.startsWith('http')
                      ? personal.github
                      : `https://${personal.github}`
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {personal.github.replace(/^https?:\/\/(www\.)?github\.com\//, 'gh/')}
                </a>
              </span>
            )}
          </div>
        )}
      </header>

      {/* Professional Summary */}
      {summary && summary.trim() && (
        <section className="resume-section modern-section">
          <h2 className="section-heading">Professional Summary</h2>
          <div className="section-divider" />
          <p className="summary-text">{summary}</p>
        </section>
      )}

      {/* Work Experience */}
      {experience && experience.length > 0 && (
        <section className="resume-section modern-section">
          <h2 className="section-heading">Work Experience</h2>
          <div className="section-divider" />
          <div className="entries-list">
            {experience.map((exp) => (
              <article key={exp.id || `${exp.company}-${exp.title}`} className="resume-entry resume-item-block">
                <div className="entry-header">
                  <div>
                    <h3 className="entry-title">{exp.title || 'Position Title'}</h3>
                    <p className="entry-subtitle">
                      <span className="company-name">{exp.company || 'Company Name'}</span>
                      {exp.location && <span className="entry-location"> • {exp.location}</span>}
                    </p>
                  </div>
                  <div className="entry-dates">
                    {exp.startDate || ''}
                    {exp.startDate && (exp.endDate || exp.current) ? ' — ' : ''}
                    {exp.current ? 'Present' : exp.endDate || ''}
                  </div>
                </div>
                {exp.description && (
                  <div className="entry-description">
                    {exp.description
                      .split('\n')
                      .filter((line) => line.trim())
                      .map((bullet, idx) => (
                        <p key={idx} className="bullet-item">
                          {bullet.startsWith('•') || bullet.startsWith('-')
                            ? bullet
                            : `• ${bullet}`}
                        </p>
                      ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Technical Projects */}
      {projects && projects.length > 0 && (
        <section className="resume-section modern-section">
          <h2 className="section-heading">Key Projects</h2>
          <div className="section-divider" />
          <div className="entries-list">
            {projects.map((proj) => (
              <article key={proj.id || proj.name} className="resume-entry resume-item-block">
                <div className="entry-header">
                  <div>
                    <h3 className="entry-title">
                      {proj.name || 'Project Name'}
                      {proj.role && <span className="entry-role"> | {proj.role}</span>}
                    </h3>
                    {proj.techStack && (
                      <p className="entry-tech-stack">Tech: {proj.techStack}</p>
                    )}
                  </div>
                  {proj.link && (
                    <div className="entry-link">
                      <a href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`} target="_blank" rel="noreferrer">
                        {proj.link.replace(/^https?:\/\//, '')}
                      </a>
                    </div>
                  )}
                </div>
                {proj.description && (
                  <div className="entry-description">
                    {proj.description
                      .split('\n')
                      .filter((line) => line.trim())
                      .map((bullet, idx) => (
                        <p key={idx} className="bullet-item">
                          {bullet.startsWith('•') || bullet.startsWith('-')
                            ? bullet
                            : `• ${bullet}`}
                        </p>
                      ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Education */}
      {education && education.length > 0 && (
        <section className="resume-section modern-section">
          <h2 className="section-heading">Education</h2>
          <div className="section-divider" />
          <div className="entries-list">
            {education.map((edu) => (
              <article key={edu.id || `${edu.school}-${edu.degree}`} className="resume-entry resume-item-block">
                <div className="entry-header">
                  <div>
                    <h3 className="entry-title">
                      {edu.degree || 'Degree'}
                      {edu.field && ` in ${edu.field}`}
                    </h3>
                    <p className="entry-subtitle">
                      <span className="school-name">{edu.school || 'University / Institution'}</span>
                      {edu.location && <span> • {edu.location}</span>}
                    </p>
                  </div>
                  <div className="entry-dates">
                    {edu.graduationDate || ''}
                  </div>
                </div>
                {edu.gpa && <p className="entry-extra">{edu.gpa}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Skills */}
      {skills && skills.length > 0 && (
        <section className="resume-section modern-section">
          <h2 className="section-heading">Technical Competencies</h2>
          <div className="section-divider" />
          <div className="skills-grid">
            {skills.map((skillGroup) => (
              <div key={skillGroup.id || skillGroup.category} className="skill-category-row">
                <strong className="skill-category-label">
                  {skillGroup.category}:
                </strong>
                <span className="skill-items-text"> {skillGroup.items}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {!hasPersonal && experience.length === 0 && education.length === 0 && (
        <div className="empty-preview-hint">
          <p>Fill out the editor sections on the left or click "Load Sample Data" to see your live resume here.</p>
        </div>
      )}
    </div>
  );
}
