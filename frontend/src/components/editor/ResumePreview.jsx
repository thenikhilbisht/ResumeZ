import ModernTemplate from './templates/ModernTemplate';
import ClassicTemplate from './templates/ClassicTemplate';
import MinimalTemplate from './templates/MinimalTemplate';
import ExecutiveTemplate from './templates/ExecutiveTemplate';
import TechnicalTemplate from './templates/TechnicalTemplate';

export default function ResumePreview({ resumeData, template, zoom = 1 }) {
  const selectedTemplate = template || resumeData?.template || 'modern';

  return (
    <div className="resume-preview-viewport resume-print-viewport">
      <div
        id="resume-print-sheet"
        className="resume-preview-sheet resume-print-sheet"
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: 'top center',
        }}
      >
        <div className="resume-print-frame" aria-hidden="true" />
        {selectedTemplate === 'classic' && <ClassicTemplate resumeData={resumeData} />}
        {selectedTemplate === 'minimal' && <MinimalTemplate resumeData={resumeData} />}
        {selectedTemplate === 'executive' && <ExecutiveTemplate resumeData={resumeData} />}
        {selectedTemplate === 'technical' && <TechnicalTemplate resumeData={resumeData} />}
        {selectedTemplate !== 'classic' &&
          selectedTemplate !== 'minimal' &&
          selectedTemplate !== 'executive' &&
          selectedTemplate !== 'technical' && (
            <ModernTemplate resumeData={resumeData} />
          )}
        <div className="resume-print-footer">
          Created with ResumeZ | resume-z.netlify.app
        </div>
      </div>
    </div>
  );
}
