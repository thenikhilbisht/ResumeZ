import { Mail, Phone, MapPin, Globe, GitBranch } from 'lucide-react';

export default function TechnicalTemplate({ resumeData }) {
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
    <div className="resume-sheet template-technical">
      {/* Tech Header */}
      <header className="tech-header">
        <div className="tech-header-main">
          <h1 className="candidate-name">{personal.fullName || 'Candidate Name'}</h1>
          {personal.headline && <div className="tech-headline">{personal.headline}</div>}
        </div>

        {hasContact && (
          <div className="tech-contact-row">
            {personal.email && (
              <span className="contact-tag">
                <Mail size={11} />
                <span>{personal.email}</span>
              </span>
            )}
            {personal.phone && (
              <span className="contact-tag">
                <Phone size={11} />
                <span>{personal.phone}</span>
              </span>
            )}
            {personal.location && (
              <span className="contact-tag">
                <MapPin size={11} />
                <span>{personal.location}</span>
              </span>
            )}
            {personal.github && (
              <span className="contact-tag">
                <GitBranch size={11} />
                <span>{personal.github}</span>
              </span>
            )}
            {personal.linkedin && (
              <span className="contact-tag">
                <Globe size={11} />
                <span>{personal.linkedin}</span>
              </span>
            )}
          </div>
        )}
      </header>

      {/* Technical Summary */}
      {summary && (
        <section className="tech-section">
          <h2 className="tech-section-heading">SYSTEM PROFILE &amp; ARCHITECTURE BACKGROUND</h2>
          <p className="tech-summary-text">{summary}</p>
        </section>
      )}

      {/* Skills Top-Priority for Engineering */}
      {skills.length > 0 && (
        <section className="tech-section">
          <h2 className="tech-section-heading">TECHNICAL STACK &amp; DOMAIN SPECIALTIES</h2>
          <div className="tech-skills-matrix">
            {skills.map((skill, idx) => (
              <div key={skill.id || `tech-sk-${idx}`} className="matrix-row">
                <span className="matrix-cat">{skill.category}</span>
                <span className="matrix-pills">{skill.items}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Engineering Experience */}
      {experience.length > 0 && (
        <section className="tech-section">
          <h2 className="tech-section-heading">ENGINEERING WORK HISTORY</h2>
          <div className="tech-exp-list">
            {experience.map((exp, idx) => (
              <div key={exp.id || `tech-exp-${idx}`} className="tech-exp-item">
                <div className="tech-exp-header">
                  <div className="role-and-company">
                    <span className="role">{exp.title}</span>
                    <span className="company"> // {exp.company}</span>
                    {exp.location && <span className="loc"> [{exp.location}]</span>}
                  </div>
                  <span className="dates">
                    {exp.startDate} - {exp.endDate}
                  </span>
                </div>
                {exp.description && (
                  <div className="tech-exp-bullets">
                    {exp.description.split('\n').map((line, i) => {
                      const trimmed = line.trim();
                      if (!trimmed) return null;
                      return (
                        <p key={i} className="bullet">
                          &gt; {trimmed.replace(/^[•\-*]\s*/, '')}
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

      {/* Production Projects */}
      {projects.length > 0 && (
        <section className="tech-section">
          <h2 className="tech-section-heading">PRODUCTION SYSTEMS &amp; OPEN SOURCE</h2>
          <div className="tech-projects-grid">
            {projects.map((proj, idx) => (
              <div key={proj.id || `tech-proj-${idx}`} className="tech-project-item">
                <div className="proj-header-row">
                  <span className="proj-name">{proj.name}</span>
                  {proj.role && <span className="proj-role">({proj.role})</span>}
                  {proj.link && <span className="proj-link">{proj.link}</span>}
                </div>
                {proj.techStack && (
                  <div className="proj-tech-pill-row">
                    <code>Stack: {proj.techStack}</code>
                  </div>
                )}
                {proj.description && <p className="proj-desc">{proj.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Education */}
      {education.length > 0 && (
        <section className="tech-section">
          <h2 className="tech-section-heading">EDUCATION &amp; DEGREES</h2>
          <div className="tech-edu-list">
            {education.map((edu, idx) => (
              <div key={edu.id || `tech-edu-${idx}`} className="tech-edu-row">
                <span className="edu-deg">
                  {edu.degree} {edu.field ? `in ${edu.field}` : ''}
                </span>
                <span className="edu-sch">{edu.school}</span>
                <span className="edu-dt">{edu.graduationDate}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
