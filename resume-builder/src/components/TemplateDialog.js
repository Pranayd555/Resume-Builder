import React from 'react';
import { Modal } from './ui';

// Blocks inserted into the template editor. Their inline styles are part of
// the content (they end up in the PDF), so they stay as written.
const templates = [
  {
    title: 'A4 Page Layout',
    content: `<div class="a4-page" >
  <h2 style="margin-top: 0;">A4 Page Content</h2>
  <p>This is an A4-sized page container. Add your content here. The page dimensions are 210mm × 297mm, matching standard A4 paper size.</p>
</div>
`
  },
  {
    title: 'Right Heavy Two Block',
    content: `<div style="margin: 5px 0; display: flex;">
    <div style="flex: 1; background: #f8f9fa; padding: 16px; border-radius: 8px; margin-right: 1%;">
      <h3 style="margin-top: 0; color: #2c3e50;">Left Column</h3>
      <p style="color: #555;">Add your content here. You can replace this with text, lists, or images.</p>
    </div>
    <div style="flex: 2; background: #ffffff; border: 1px solid #eee; padding: 16px; border-radius: 8px;">
      <h3 style="margin-top: 0; color: #2c3e50;">Right Column</h3>
      <p style="color: #555;">This section can hold additional details or visuals.</p>
    </div>
  </div>`
  },
  {
    title: 'Left Heavy Two Block',
    content: `<div style="margin: 5px 0; display: flex;">
    <div style="flex: 2; background: #f8f9fa; padding: 16px; border-radius: 8px; margin-right: 1%;">
      <h3 style="margin-top: 0; color: #2c3e50;">Left Column</h3>
      <p style="color: #555;">Add your content here. You can replace this with text, lists, or images.</p>
    </div>
    <div style="flex: 1; background: #ffffff; border: 1px solid #eee; padding: 16px; border-radius: 8px;">
      <h3 style="margin-top: 0; color: #2c3e50;">Right Column</h3>
      <p style="color: #555;">This section can hold additional details or visuals.</p>
    </div>
  </div>`
  },
  {
    title: 'Equal Two Block',
    content: `<div style="margin: 5px 0; display: flex;">
    <div style="flex: 1; background: #f8f9fa; padding: 16px; border-radius: 8px; margin-right: 1%;">
      <h3 style="margin-top: 0; color: #2c3e50;">Left Column</h3>
      <p style="color: #555;">Add your content here. You can replace this with text, lists, or images.</p>
    </div>
    <div style="flex: 1; background: #ffffff; border: 1px solid #eee; padding: 16px; border-radius: 8px;">
      <h3 style="margin-top: 0; color: #2c3e50;">Right Column</h3>
      <p style="color: #555;">This section can hold additional details or visuals.</p>
    </div>
  </div>`
  },
  {
    title: 'Highlighted Box',
    content: `<div style="background: #fff7e5; border-left: 6px solid #f39c12; padding: 5px; border-radius: 6px; margin: 5px 0;">
      <strong style="color: #e67e22;">Note:</strong> You can use this section to highlight important information or warnings.
    </div>
`
  },
  {
    title: 'Centered Title Section',
    content: `<div class="template-block" style="text-align: center; padding: 5px; margin: 5px 0;"><h2>Section Title</h2><p>Write something here...</p></div>
`
  },
  {
    title: 'Info Card',
    content: `<div class="template-block" style="border: 1px solid #e0e0e0; padding: 5px; margin: 5px 0; background: #f9f9f9;"><h3 style="margin-top: 0;">Card Title</h3><p>Card content goes here...</p></div>
`
  },
  {
    title: 'Three Column Layout',
    content: `<div style="margin: 5px 0; display: flex;">
    <div style="flex: 1; background: #f8f9fa; padding: 16px; border-radius: 8px; margin-right: 1%;">
      <h3 style="margin-top: 0; color: #2c3e50;">Column 1</h3>
      <p style="color: #555;">Add your content here. You can replace this with text, lists, or images.</p>
    </div>
    <div style="flex: 1; background: #ffffff; border: 1px solid #eee; padding: 16px; border-radius: 8px; margin-right: 1%;">
      <h3 style="margin-top: 0; color: #2c3e50;">Column 2</h3>
      <p style="color: #555;">This section can hold additional details or visuals.</p>
    </div>
    <div style="flex: 1; background: #f8f9fa; padding: 16px; border-radius: 8px;">
      <h3 style="margin-top: 0; color: #2c3e50;">Column 3</h3>
      <p style="color: #555;">Use this space for more content or information.</p>
    </div>
  </div>`
  },
  {
    title: 'Call to Action Box',
    content: `<div class="template-block" style="background: #e9ecef; color: #666; padding: 5px; margin: 5px 0; text-align: left;"><h3 style="margin-top: 0; color: #666;">Call to Action</h3><p>Your message here...</p></div>
`
  },
  {
    title: 'Quote/Testimonial Block',
    content: `<div style="border-left: 4px solid #3498db; padding: 5px 10px; margin: 5px 0; background: #f8fbff; border-radius: 6px;">
    <p style="font-style: italic; color: #555;">"This is a sample quote or testimonial block that looks elegant and clean."</p>
    <p style="text-align: right; font-weight: 600; color: #2c3e50;">– Author Name</p>
    </div>
`
  },
  {
    title: 'Section header Divider',
    content: `<div style="margin: 5px 0; text-align: center;">
      <h2 style="display: inline-block; background: #f1f3f4; padding: 8px 20px; border-radius: 25px; font-weight: 600; color: #333;">
        Section Title
      </h2>
    </div>
`
  },
  {
    title: 'Info Card Grid',
    content: `<div style="margin: 5px 0; display: flex;">
    <div style="flex: 1; background: #f8f9fa; border-radius: 10px; padding: 16px; box-shadow: 0 2px 6px rgba(0,0,0,0.05); margin-right: 1%;">
      <h4 style="margin-top: 0;">Card 1</h4>
      <p style="color: #555;">Small description or feature detail goes here.</p>
    </div>
    <div style="flex: 1; background: #f8f9fa; border-radius: 10px; padding: 16px; box-shadow: 0 2px 6px rgba(0,0,0,0.05); margin-right: 1%;">
      <h4 style="margin-top: 0;">Card 2</h4>
      <p style="color: #555;">Use these to show benefits, points, or key info.</p>
    </div>
    <div style="flex: 1; background: #f8f9fa; border-radius: 10px; padding: 16px; box-shadow: 0 2px 6px rgba(0,0,0,0.05);">
      <h4 style="margin-top: 0;">Card 3</h4>
      <p style="color: #555;">Easily editable in CKEditor content area.</p>
    </div>
  </div>
`
  },
  {
    title: 'Highlighted Statistics Banner',
    content: `<div style="background: #2563eb; color: white; padding: 5px; border-radius: 12px; text-align: center; margin: 5px 0;">
    <h2 style="margin: 0;">Key result</h2>
    <p style="margin: 8px 0 0;">Replace this with a number you can back up.</p>
  </div>
`
  }
];

// Plain-text preview of a block: tags become spaces, cut at 70 characters.
const previewText = (html) => {
  const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/\.{3}/g, '').trim();
  return text.length > 70 ? `${text.slice(0, 70).trimEnd()}…` : text;
};

// Picker for the editor's "Template" button: click a block to insert it.
const TemplateDialog = ({ isOpen, onClose, onInsertTemplate }) => {
  const handleTemplateSelect = (template) => {
    onInsertTemplate(template.content);
    onClose();
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="xl"
      title="Insert a template block"
      description="Click a block to add it to your template. You can edit it after."
    >
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((template) => (
          <li key={template.title}>
            <button
              type="button"
              onClick={() => handleTemplateSelect(template)}
              className="flex h-full w-full flex-col rounded-card border border-line bg-surface p-4 text-left shadow-card transition-colors duration-150 ease-out hover:border-accent hover:bg-raised"
            >
              <span className="text-sm font-semibold text-ink">{template.title}</span>
              <span className="mt-2 line-clamp-2 text-xs text-ink-3">
                {previewText(template.content)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
};

export default TemplateDialog;
