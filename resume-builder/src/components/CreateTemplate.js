import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import AILoader from './annimations/AILoader';
import { apiHelpers, resumeAPI } from '../services/api';
import CustomCKEditorComponent from './customCkeditor';
import { ArrowLeftIcon, DocumentArrowDownIcon } from '@heroicons/react/24/outline';
import { Button, Modal, PageHeader } from './ui';

const CreateTemplate = () => {
	const navigate = useNavigate();
	const [templateContent, setTemplateContent] = useState(`
		<div style="background: #000000ff; color: white; padding: 20px; border-radius: 10px; margin-bottom: 30px;">
            <h2 style="color: white; margin: 0 0 10px 0; font-size: 1.8rem;">John Smith</h2>
            <p style="margin: 5px 0; font-size: 1.1rem; opacity: 0.9;">Senior Software Engineer</p>
            <p style="margin: 5px 0; font-size: 1rem; opacity: 0.8;">mailto: john.smith@email.com | tel: (555) 123-4567 | <a style="color: white;" href="https://linkedin.com/in/johnsmith">linkedin.com/in/johnsmith</a></p>
          </div>
          
          <h3 style="color: #34495e; border-bottom: 2px solid #3498db; padding-bottom: 8px; margin-top: 25px;">Profile Summary</h3>
          <p style="line-height: 1.6; color: #2c3e50;">
            Experienced software engineer with 5+ years of expertise in full-stack development, 
            cloud architecture, and team leadership. Proven track record of delivering scalable 
            solutions and driving technical innovation in fast-paced environments.
          </p>
          
          <h3 style="color: #34495e; border-bottom: 2px solid #3498db; padding-bottom: 8px; margin-top: 25px;">Technical Skills</h3>
          <ul style="line-height: 1.6; color: #2c3e50;">
            <li><strong>Programming Languages:</strong> JavaScript, Python, Java, TypeScript</li>
            <li><strong>Frameworks:</strong> React, Node.js, Django, Spring Boot</li>
            <li><strong>Cloud & DevOps:</strong> AWS, Docker, Kubernetes, CI/CD</li>
            <li><strong>Databases:</strong> PostgreSQL, MongoDB, Redis</li>
          </ul>
          
          <h3 style="color: #34495e; border-bottom: 2px solid #3498db; padding-bottom: 8px; margin-top: 25px;">Professional Experience</h3>
          
          <div style="margin-bottom: 20px;">
            <h4 style="color: #2c3e50; margin: 0 0 5px 0; font-size: 1.2rem;">Senior Software Engineer</h4>
            <p style="margin: 0; color: #7f8c8d; font-style: italic;">TechCorp Inc. | 2021 - Present</p>
            <ul style="line-height: 1.6; color: #2c3e50; margin-top: 10px;">
              <li>Led development of microservices architecture serving 1M+ users</li>
              <li>Improved system performance by 40% through optimization initiatives</li>
              <li>Mentored junior developers and established coding best practices</li>
            </ul>
          </div>
          
          <div style="margin-bottom: 20px;">
            <h4 style="color: #2c3e50; margin: 0 0 5px 0; font-size: 1.2rem;">Software Engineer</h4>
            <p style="margin: 0; color: #7f8c8d; font-style: italic;">InnovateSoft Solutions | 2019 - 2021</p>
            <ul style="line-height: 1.6; color: #2c3e50; margin-top: 10px;">
              <li>Developed full-stack web applications using React and Node.js</li>
              <li>Collaborated with cross-functional teams to deliver high-quality software</li>
              <li>Implemented automated testing strategies reducing bugs by 30%</li>
            </ul>
          </div>
          
          <h3 style="color: #34495e; border-bottom: 2px solid #3498db; padding-bottom: 8px; margin-top: 25px;">Education</h3>
          <div style="margin-bottom: 15px;">
            <h4 style="color: #2c3e50; margin: 0 0 5px 0; font-size: 1.2rem;">Bachelor of Science in Computer Science</h4>
            <p style="margin: 0; color: #7f8c8d; font-style: italic;">University of Technology | 2015 - 2019</p>
            <p style="margin: 5px 0 0 0; color: #2c3e50;">GPA: 3.8/4.0 | Magna Cum Laude</p>
          </div>
          
          <h3 style="color: #34495e; border-bottom: 2px solid #3498db; padding-bottom: 8px; margin-top: 25px;">Key Achievements</h3>
          <ul style="line-height: 1.6; color: #2c3e50;">
            <li><strong>Awarded "Employee of the Year"</strong> for outstanding performance and innovation</li>
            <li><strong>Led team of 8 developers</strong> in successful product launch</li>
            <li><strong>Open source contributor</strong> with 500+ GitHub stars across projects</li>
            <li><strong>Technical speaker</strong> at 3 major industry conferences</li>
          </ul>`);
	const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
	const [isAILoading, setIsAILoading] = useState(false);
	const [isSavingDraft, setIsSavingDraft] = useState(false);

	// Fetch draft on mount
	React.useEffect(() => {
		const fetchDraft = async () => {
			try {
				setIsAILoading(true);
				const response = await resumeAPI.getDraftTemplate();
				if (response.success && response.data && response.data.content) {
					setTemplateContent(response.data.content);
					toast.success('Draft loaded');
				}
			} catch (error) {
				console.error('Error fetching draft:', error);
			} finally {
				setIsAILoading(false);
			}
		};

		fetchDraft();
	}, []);

	const handleSaveDraft = async () => {
		if (!templateContent || templateContent.trim() === '') {
			toast.error('The template is empty. Add some content first.');
			return;
		}

		setIsSavingDraft(true);
		try {
			await resumeAPI.saveDraftTemplate({ content: templateContent });
			toast.success('Draft saved');
		} catch (error) {
			console.error('Error saving draft:', error);
			toast.error('Could not save the draft. Try again.');
		} finally {
			setIsSavingDraft(false);
		}
	};

	const handleGeneratePDF = async () => {
		if (!templateContent || templateContent.trim() === '') {
			toast.error('Add some content to the template before generating a PDF.');
			return;
		}

		// Use DOMParser to safely remove CKEditor artifacts
		const parser = new DOMParser();
		const doc = parser.parseFromString(templateContent, 'text/html');

		// Remove the type-around widgets and other CKEditor artifacts
		const artifacts = doc.querySelectorAll('.ck.ck-reset_all.ck-widget__type-around, .ck-widget__type-around__fake-caret, .ck-widget__type-around__button');
		artifacts.forEach(el => el.remove());

		// Remove CKEditor wrapper divs (.template-block-widget and .template-block-content)
		// These add unwanted margins (margin:10px 0) to the PDF
		const templateWidgets = doc.querySelectorAll('.template-block-widget');
		templateWidgets.forEach(widget => {
			// Find the .template-block-content div inside
			const contentDiv = widget.querySelector('.template-block-content');
			if (contentDiv) {
				// Get the inner content (e.g., .a4-page)
				const innerContent = contentDiv.innerHTML;
				// Create a temporary div to hold the inner content
				const temp = doc.createElement('div');
				temp.innerHTML = innerContent;
				// Replace the entire widget with just the inner content
				while (temp.firstChild) {
					widget.parentNode.insertBefore(temp.firstChild, widget);
				}
			}
			// Remove the now-empty widget wrapper
			widget.remove();
		});

		const updatedContent = doc.body.innerHTML;
		console.log('Generating PDF...', updatedContent);
		setIsGeneratingPDF(true);
		try {
			// The API returns the Blob directly
			const blob = await resumeAPI.createTemplate(updatedContent);

			const url = window.URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = 'custom-template.pdf';
			document.body.appendChild(a);
			a.click();
			window.URL.revokeObjectURL(url);
			document.body.removeChild(a);

			// Show success message
			toast.success('PDF ready');
		} catch (error) {
			console.error('Error generating PDF:', error);
			const errorMessage = apiHelpers.formatError(error);
			toast.error(errorMessage);
		} finally {
			setIsGeneratingPDF(false);
		}
	};

	// Handle AI content changes
	const handleAIContentChange = (newContent) => {
		setTemplateContent(newContent);
		setIsAILoading(false);
	};

	// Handle AI loading state
	const handleAILoading = (loading) => {
		setIsAILoading(loading);
	};

	// Back to dashboard function
	const handleBackToDashboard = () => {
		navigate('/dashboard');
	};

	return (
		<div className="min-h-screen bg-canvas pt-16">
			<div className="mx-auto max-w-page px-4 py-8 sm:px-6 lg:py-10">
				<button
					type="button"
					onClick={handleBackToDashboard}
					className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-2 transition-colors duration-150 ease-out hover:text-ink"
				>
					<ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
					Resumes
				</button>

				<PageHeader
					eyebrow="Templates"
					title="Create a template"
					description="Design your own resume layout in the editor. Save it as a draft to come back later, or generate a PDF."
				/>

				<div className="text-sm text-ink">
					<CustomCKEditorComponent
						value={templateContent}
						onChange={setTemplateContent}
						placeholder="Start designing your template here"
						configType="pro"
						showAIButton={true}
						isProMode={true}
						onAIContentChange={handleAIContentChange}
						onAILoading={handleAILoading}
					/>
				</div>

				<div className="mt-6 flex flex-col-reverse gap-2 border-t border-line pt-6 sm:flex-row sm:justify-end">
					<Button
						onClick={handleSaveDraft}
						disabled={isSavingDraft || isGeneratingPDF}
						loading={isSavingDraft}
					>
						{isSavingDraft ? 'Saving' : 'Save draft'}
					</Button>
					<Button
						variant="brand"
						icon={DocumentArrowDownIcon}
						onClick={handleGeneratePDF}
						disabled={isGeneratingPDF || isSavingDraft}
						loading={isGeneratingPDF}
					>
						{isGeneratingPDF ? 'Generating PDF' : 'Generate PDF'}
					</Button>
				</div>
			</div>

			{/* AI loader: blocks the editor while AI writes or the draft loads */}
			<Modal open={isAILoading} onClose={() => {}} dismissible={false} size="sm">
				<AILoader
					title="Building your template"
					subtitle="This usually takes 10 to 30 seconds."
					compact={false}
				/>
			</Modal>

			{/* PDF generation: blocks the page while the server builds the PDF */}
			<Modal open={isGeneratingPDF} onClose={() => {}} dismissible={false} size="sm">
				<AILoader
					title="Generating your PDF"
					subtitle="Building the PDF from your template. This can take a few seconds."
				/>
			</Modal>
		</div>
	);
};

export default CreateTemplate;
