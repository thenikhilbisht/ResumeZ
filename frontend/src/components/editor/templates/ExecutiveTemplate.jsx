import { Mail, Phone, MapPin, Globe } from 'lucide-react';

export default function ExecutiveTemplate({ resumeData }) {
  const {
    personal = {},
    summary = '',
    experience = [],
    education = [],
    skills = [],
    projects = [],
  } = resumeData || {};

  const hasContact =
    personal.email ||
    personal.phone ||
    personal.location ||
    personal.website ||
    personal.linkedin ||
    personal.github;

  return (
    <div className="resume-sheet template-executive">
      {/* Executive Header */}
      <header className="executive-header">
        <h1 className="candidate-name">{personal.fullName || 'Candidate Name'}</h1>
        {personal.headline && <div className="executive-title">{personal.headline}</div>}

        {hasContact && (
          <div className="executive-contact-bar">
            {personal.email && (
              <span className="contact-item">
                <Mail size={12} />
                <span>{personal.email}</span>
              </span>
            )}
            {personal.phone && (
              <span className="contact-item">
                <Phone size={12} />
                <span>{personal.phone}</span>
              </span>
            )}
            {personal.location && (
              <span className="contact-item">
                <MapPin size={12} />
                <span>{personal.location}</span>
              </span>
            )}
            {personal.linkedin && (
              <span className="contact-item">
                <Globe size={12} />
                <span>{personal.linkedin}</span>
              </span>
            )}
          </div>
        )}
      </header>

      {/* Summary */}
      {summary && (
        <section className="executive-section">
          <h2 className="section-title">Executive Profile</h2>
          <div className="section-divider" />
          <p className="summary-paragraph">{summary}</p>
        </section>
      )}

      {/* Experience */}
      {experience.length > 0 && (
        <section className="executive-section">
          <h2 className="section-title">Executive &amp; Professional Experience</h2>
          <div className="section-divider" />
          <div className="experience-list">
            {experience.map((exp, idx) => (
              <div key={exp.id || `exp-${idx}`} className="exp-entry">
                <div className="exp-top-row">
                  <div className="exp-role-company">
                    <span className="exp-role">{exp.title}</span>
                    <span className="exp-company"> | {exp.company}</span>
                    {exp.location && <span className="exp-loc"> ({exp.location})</span>}
                  </div>
                  <span className="exp-dates">
                    {exp.startDate} - {exp.endDate}
                  </span>
                </div>
                {exp.description && (
                  <div className="exp-desc">
                    {exp.description.split('\n').map((line, i) => {
                      const trimmed = line.trim();
                      if (!trimmed) return null;
                      return (
                        <p key={i} className="bullet-point">
                          {trimmed.startsWith('•') || trimmed.startsWith('-')
                            ? trimmed
                            : `• ${trimmed}`}
                        </p>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Key Projects & Leadership */}
      {projects.length > 0 && (
        <section className="executive-section">
          <h2 className="section-title">Key Strategic Initiatives &amp; Projects</h2>
          <div className="section-divider" />
          <div className="projects-grid">
            {projects.map((proj, idx) => (
              <div key={proj.id || `proj-${idx}`} className="project-entry">
                <div className="project-top-row">
                  <span className="project-title">{proj.name}</span>
                  {proj.role && <span className="project-role">({proj.role})</span>}
                </div>
                {proj.techStack && (
                  <div className="project-tech">Core Technologies: {proj.techStack}</div>
                )}
                {proj.description && <p className="project-desc">{proj.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Core Competencies */}
      {skills.length > 0 && (
        <section className="executive-section">
          <h2 className="section-title">Core Competencies &amp; Technical Capabilities</h2>
          <div className="section-divider" />
          <div className="skills-category-table">
            {skills.map((skill, idx) => (
              <div key={skill.id || `skill-${idx}`} className="skill-row">
                <span className="skill-category-label">{skill.category}:</span>
                <span className="skill-items">{skill.items}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Education */}
      {education.length > 0 && (
        <section className="executive-section">
          <h2 className="section-title">Education &amp; Credentials</h2>
          <div className="section-divider" />
          <div className="education-list">
            {education.map((edu, idx) => (
              <div key={edu.id || `edu-${idx}`} className="edu-entry">
                <div className="edu-top-row">
                  <span className="edu-degree">
                    {edu.degree} {edu.field ? `in ${edu.field}` : ''}
                  </span>
                  <span className="edu-school">{edu.school}</span>
                  <span className="edu-date">{edu.graduationDate}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
