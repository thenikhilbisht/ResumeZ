export default function MinimalTemplate({ resumeData }) {
  const {
    personal = {},
    summary = '',
    experience = [],
    education = [],
    skills = [],
    projects = [],
  } = resumeData || {};

  return (
    <div className="resume-sheet minimal-template" id="resume-print-area">
      {/* Left-Aligned Clean Header */}
      <header className="resume-header minimal-header">
        <div className="minimal-header-left">
          <h1 className="minimal-name">{personal.fullName || 'Your Full Name'}</h1>
          {personal.headline && (
            <p className="minimal-headline">{personal.headline}</p>
          )}
        </div>
        <div className="minimal-contact-col">
          {personal.email && (
            <div className="minimal-contact-item">
              <span className="minimal-meta-label">email:</span>{' '}
              <a href={`mailto:${personal.email}`}>{personal.email}</a>
            </div>
          )}
          {personal.phone && (
            <div className="minimal-contact-item">
              <span className="minimal-meta-label">phone:</span> {personal.phone}
            </div>
          )}
          {personal.location && (
            <div className="minimal-contact-item">
              <span className="minimal-meta-label">loc:</span> {personal.location}
            </div>
          )}
          {personal.linkedin && (
            <div className="minimal-contact-item">
              <span className="minimal-meta-label">in:</span>{' '}
              <a
                href={personal.linkedin.startsWith('http') ? personal.linkedin : `https://${personal.linkedin}`}
                target="_blank"
                rel="noreferrer"
              >
                {personal.linkedin.replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//, '')}
              </a>
            </div>
          )}
          {personal.github && (
            <div className="minimal-contact-item">
              <span className="minimal-meta-label">gh:</span>{' '}
              <a
                href={personal.github.startsWith('http') ? personal.github : `https://${personal.github}`}
                target="_blank"
                rel="noreferrer"
              >
                {personal.github.replace(/^https?:\/\/(www\.)?github\.com\//, '')}
              </a>
            </div>
          )}
          {personal.website && (
            <div className="minimal-contact-item">
              <span className="minimal-meta-label">web:</span>{' '}
              <a
                href={personal.website.startsWith('http') ? personal.website : `https://${personal.website}`}
                target="_blank"
                rel="noreferrer"
              >
                {personal.website.replace(/^https?:\/\//, '')}
              </a>
            </div>
          )}
        </div>
      </header>

      {/* Summary */}
      {summary && summary.trim() && (
        <section className="resume-section minimal-section">
          <h2 className="minimal-section-title">ABOUT</h2>
          <div className="minimal-section-content">
            <p className="minimal-summary-text">{summary}</p>
          </div>
        </section>
      )}

      {/* Experience */}
      {experience && experience.length > 0 && (
        <section className="resume-section minimal-section">
          <h2 className="minimal-section-title">EXPERIENCE</h2>
          <div className="minimal-section-content">
            {experience.map((exp) => (
              <article key={exp.id || `${exp.company}-${exp.title}`} className="minimal-entry resume-item-block">
                <div className="minimal-entry-header">
                  <div className="minimal-title-group">
                    <h3 className="minimal-role">{exp.title || 'Job Title'}</h3>
                    <span className="minimal-company-location">
                      {exp.company || 'Company'}
                      {exp.location ? `, ${exp.location}` : ''}
                    </span>
                  </div>
                  <span className="minimal-date-badge">
                    {exp.startDate || ''}
                    {exp.startDate && (exp.endDate || exp.current) ? ' — ' : ''}
                    {exp.current ? 'Present' : exp.endDate || ''}
                  </span>
                </div>
                {exp.description && (
                  <div className="minimal-description">
                    {exp.description
                      .split('\n')
                      .filter((line) => line.trim())
                      .map((bullet, idx) => (
                        <p key={idx} className="minimal-bullet">
                          {bullet.startsWith('•') || bullet.startsWith('-')
                            ? bullet
                            : `– ${bullet}`}
                        </p>
                      ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Projects */}
      {projects && projects.length > 0 && (
        <section className="resume-section minimal-section">
          <h2 className="minimal-section-title">PROJECTS</h2>
          <div className="minimal-section-content">
            {projects.map((proj) => (
              <article key={proj.id || proj.name} className="minimal-entry resume-item-block">
                <div className="minimal-entry-header">
                  <div className="minimal-title-group">
                    <h3 className="minimal-role">
                      {proj.name}
                      {proj.role ? <span className="minimal-subrole"> ({proj.role})</span> : ''}
                    </h3>
                    {proj.techStack && (
                      <span className="minimal-stack">[{proj.techStack}]</span>
                    )}
                  </div>
                  {proj.link && (
                    <a
                      href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`}
                      target="_blank"
                      rel="noreferrer"
                      className="minimal-link"
                    >
                      {proj.link.replace(/^https?:\/\//, '')}
                    </a>
                  )}
                </div>
                {proj.description && (
                  <div className="minimal-description">
                    {proj.description
                      .split('\n')
                      .filter((line) => line.trim())
                      .map((bullet, idx) => (
                        <p key={idx} className="minimal-bullet">
                          {bullet.startsWith('•') || bullet.startsWith('-')
                            ? bullet
                            : `– ${bullet}`}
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
        <section className="resume-section minimal-section">
          <h2 className="minimal-section-title">EDUCATION</h2>
          <div className="minimal-section-content">
            {education.map((edu) => (
              <article key={edu.id || `${edu.school}-${edu.degree}`} className="minimal-entry resume-item-block">
                <div className="minimal-entry-header">
                  <div className="minimal-title-group">
                    <h3 className="minimal-role">
                      {edu.degree}
                      {edu.field ? ` in ${edu.field}` : ''}
                    </h3>
                    <span className="minimal-company-location">
                      {edu.school}
                      {edu.location ? ` • ${edu.location}` : ''}
                    </span>
                  </div>
                  <span className="minimal-date-badge">{edu.graduationDate || ''}</span>
                </div>
                {edu.gpa && <p className="minimal-extra">{edu.gpa}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Skills */}
      {skills && skills.length > 0 && (
        <section className="resume-section minimal-section">
          <h2 className="minimal-section-title">SKILLS</h2>
          <div className="minimal-section-content">
            <div className="minimal-skills-container">
              {skills.map((skillGroup) => (
                <div key={skillGroup.id || skillGroup.category} className="minimal-skill-group">
                  <span className="minimal-skill-cat">{skillGroup.category}:</span>{' '}
                  <span className="minimal-skill-val">{skillGroup.items}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
