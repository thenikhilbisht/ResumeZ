export const SAMPLE_RESUME_DATA = {
  template: 'modern',
  personal: {
    fullName: 'Alex Morgan',
    headline: 'Senior Full Stack & AI Systems Engineer',
    email: 'alex.morgan@example.com',
    phone: '+1 (555) 234-5678',
    location: 'San Francisco, CA',
    website: 'https://alexmorgan.dev',
    linkedin: 'linkedin.com/in/alexmorgan',
    github: 'github.com/alexmorgan',
  },
  summary:
    'Results-driven Software Engineer with 6+ years of experience designing high-throughput microservices, scalable web applications, and resilient cloud architectures. Proven track record reducing API latency by 40% and accelerating release cycles across cross-functional engineering teams.',
  experience: [
    {
      id: 'exp-1',
      title: 'Senior Software Engineer',
      company: 'TechFlow Systems',
      location: 'San Francisco, CA',
      startDate: 'Jan 2023',
      endDate: 'Present',
      current: true,
      description:
        '• Architected event-driven microservices using FastAPI and Kafka, reducing 99th-percentile response latency by 42%.\n• Spearheaded migration of legacy relational schemas to PostgreSQL with optimized indexing, handling 15M+ daily queries.\n• Mentored 5 mid-level engineers on automated testing, clean architecture, and distributed system monitoring.',
    },
    {
      id: 'exp-2',
      title: 'Full Stack Developer',
      company: 'Apex Cloud Solutions',
      location: 'Austin, TX',
      startDate: 'Jun 2020',
      endDate: 'Dec 2022',
      current: false,
      description:
        '• Built responsive client interfaces using React and modern CSS, improving Core Web Vitals performance by 35%.\n• Designed secure RESTful API endpoints with JWT authentication and granular role-based access control.\n• Automated CI/CD deployment pipelines using GitHub Actions and Docker, reducing release deployment time from 2 hours to 8 minutes.',
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.S. in Computer Science',
      field: 'Software Engineering',
      school: 'University of Texas at Austin',
      location: 'Austin, TX',
      graduationDate: 'May 2020',
      gpa: '3.85 / 4.0 (Dean\'s Honor List)',
    },
  ],
  skills: [
    {
      id: 'skill-1',
      category: 'Languages & Core',
      items: 'Python, TypeScript, JavaScript, SQL, HTML5, CSS3',
    },
    {
      id: 'skill-2',
      category: 'Frameworks & Libraries',
      items: 'FastAPI, React 19, Node.js, Express, SQLAlchemy, Pydantic',
    },
    {
      id: 'skill-3',
      category: 'Databases & Cloud',
      items: 'PostgreSQL, Redis, Docker, AWS (ECS, S3, RDS), Git, Linux',
    },
  ],
  projects: [
    {
      id: 'proj-1',
      name: 'CloudPulse Monitoring',
      role: 'Lead Architect',
      link: 'https://github.com/alexmorgan/cloudpulse',
      techStack: 'Python, FastAPI, Redis, React, Docker',
      description:
        '• Engineered an open-source real-time service health visualizer deployed by 1,200+ developer accounts.\n• Implemented automated alert triggers and websocket streaming with sub-50ms dashboard metric updates.',
    },
  ],
};
