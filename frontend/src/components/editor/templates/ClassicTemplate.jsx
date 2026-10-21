export default function ClassicTemplate({ resumeData }) {
  const {
    personal = {},
    summary = '',
    experience = [],
    education = [],
    skills = [],
    projects = [],
  } = resumeData || {};

  const contactPieces = [
    personal.location,
    personal.phone,
    personal.email && (
      <a key="email" href={`mailto:${personal.email}`}>{personal.email}</a>
    ),
    personal.linkedin && (
      <a
        key="linkedin"
        href={personal.linkedin.startsWith('http') ? personal.linkedin : `https://${personal.linkedin}`}
        target="_blank"
        rel="noreferrer"
      >
        {personal.linkedin.replace(/^https?:\/\/(www\.)?/, '')}
      </a>
    ),
    personal.github && (
      <a
        key="github"
        href={personal.github.startsWith('http') ? personal.github : `https://${personal.github}`}
        target="_blank"
        rel="noreferrer"
      >
        {personal.github.replace(/^https?:\/\/(www\.)?/, '')}
      </a>
    ),
    personal.website && (
      <a
        key="website"
        href={personal.website.startsWith('http') ? personal.website : `https://${personal.website}`}
        target="_blank"
        rel="noreferrer"
      >
        {personal.website.replace(/^https?:\/\/(www\.)?/, '')}
      </a>
    ),
  ].filter(Boolean);

  return (
    <div className="resume-sheet classic-template" id="resume-print-area">
      {/* Centered Classic Header */}
      <header className="resume-header classic-header">
        <h1 className="classic-name">{personal.fullName || 'Your Full Name'}</h1>
        {personal.headline && (
          <p className="classic-headline">{personal.headline}</p>
        )}

        {contactPieces.length > 0 && (
          <div className="classic-contact-line">
            {contactPieces.map((piece, i) => (
              <span key={i} className="classic-contact-part">
                {piece}
                {i < contactPieces.length - 1 && <span className="classic-bullet"> • </span>}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Summary */}
      {summary && summary.trim() && (
        <section className="resume-section classic-section">
          <h2 className="classic-heading">Professional Summary</h2>
          <hr className="classic-rule" />
          <p className="classic-summary-text">{summary}</p>
        </section>
      )}

      {/* Experience */}
      {experience && experience.length > 0 && (
        <section className="resume-section classic-section">
          <h2 className="classic-heading">Professional Experience</h2>
          <hr className="classic-rule" />
          <div className="classic-entries-list">
            {experience.map((exp) => (
              <article key={exp.id || `${exp.company}-${exp.title}`} className="classic-entry resume-item-block">
                <div className="classic-row top-row">
                  <span className="classic-company">{exp.company || 'Company Name'}</span>
                  <span className="classic-location">{exp.location || ''}</span>
                </div>
                <div className="classic-row sub-row">
                  <span className="classic-title">{exp.title || 'Job Title'}</span>
                  <span className="classic-dates">
                    {exp.startDate || ''}
                    {exp.startDate && (exp.endDate || exp.current) ? ' – ' : ''}
                    {exp.current ? 'Present' : exp.endDate || ''}
                  </span>
                </div>
                {exp.description && (
                  <ul className="classic-bullet-list">
                    {exp.description
                      .split('\n')
                      .filter((line) => line.trim())
                      .map((bullet, idx) => (
                        <li key={idx}>
                          {bullet.replace(/^[•\-*]\s*/, '')}
                        </li>
                      ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Projects */}
      {projects && projects.length > 0 && (
        <section className="resume-section classic-section">
          <h2 className="classic-heading">Key Projects</h2>
          <hr className="classic-rule" />
          <div className="classic-entries-list">
            {projects.map((proj) => (
              <article key={proj.id || proj.name} className="classic-entry resume-item-block">
                <div className="classic-row top-row">
                  <span className="classic-company">
                    {proj.name || 'Project Name'}
                    {proj.role && <span className="classic-title"> — {proj.role}</span>}
                  </span>
                  {proj.link && (
                    <span className="classic-dates">
                      <a href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`} target="_blank" rel="noreferrer">
                        {proj.link.replace(/^https?:\/\//, '')}
                      </a>
                    </span>
                  )}
                </div>
                {proj.techStack && (
                  <p className="classic-tech">Technologies: {proj.techStack}</p>
                )}
                {proj.description && (
                  <ul className="classic-bullet-list">
                    {proj.description
                      .split('\n')
                      .filter((line) => line.trim())
                      .map((bullet, idx) => (
                        <li key={idx}>
                          {bullet.replace(/^[•\-*]\s*/, '')}
                        </li>
                      ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Education */}
      {education && education.length > 0 && (
        <section className="resume-section classic-section">
          <h2 className="classic-heading">Education</h2>
          <hr className="classic-rule" />
          <div className="classic-entries-list">
            {education.map((edu) => (
              <article key={edu.id || `${edu.school}-${edu.degree}`} className="classic-entry resume-item-block">
                <div className="classic-row top-row">
                  <span className="classic-company">{edu.school || 'University Name'}</span>
                  <span className="classic-location">{edu.location || ''}</span>
                </div>
                <div className="classic-row sub-row">
                  <span className="classic-title">
                    {edu.degree || 'Degree'}
                    {edu.field ? ` in ${edu.field}` : ''}
                    {edu.gpa ? ` (GPA: ${edu.gpa})` : ''}
                  </span>
                  <span className="classic-dates">{edu.graduationDate || ''}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Skills */}
      {skills && skills.length > 0 && (
        <section className="resume-section classic-section">
          <h2 className="classic-heading">Technical Skills</h2>
          <hr className="classic-rule" />
          <div className="classic-skills-block">
            {skills.map((skillGroup) => (
              <p key={skillGroup.id || skillGroup.category} className="classic-skill-line">
                <strong>{skillGroup.category}:</strong> {skillGroup.items}
              </p>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
