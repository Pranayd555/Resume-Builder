import React, { useState, useEffect, useId } from 'react';
import { toast } from 'react-toastify';
import { resumeAPI } from '../services/api';
import CustomDropdown from './CustomDropdown';
import ColorCustomization from './ColorCustomization';
import { Button } from './ui';
import { 
  InformationCircleIcon,
  CheckIcon,
  XMarkIcon,
  ArrowPathIcon,
  PaintBrushIcon
} from '@heroicons/react/24/outline'; //heroicons

const TemplateStylingControls = ({ resumeId, currentStyling, onStylingUpdate, defaultStyling, onClose }) => {
  const [styling, setStyling] = useState({
    headerLevel: 'h3',
    headerFontSize: 18,
    fontSize: 14,
    lineSpacing: 1.3,
    sectionSpacing: 1,
    primaryFont: 'Arial',
    secondaryFont: 'Arial'
  });
  const [originalStyling, setOriginalStyling] = useState(null);
  const [pendingStyling, setPendingStyling] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [showColorCustomization, setShowColorCustomization] = useState(false);
  const [currentColors, setCurrentColors] = useState(null);
  const uid = useId();

  // Initialize styling and check for changes
  useEffect(() => {
    let initialStyling = {
      headerLevel: 'h3',
      headerFontSize: 18,
      fontSize: 14,
      lineSpacing: 1.3,
      sectionSpacing: 1,
      primaryFont: 'Arial',
      secondaryFont: 'Arial'
    };

    // Use backend default styling if available and no current styling exists
    if (defaultStyling && (!currentStyling || !currentStyling.template)) {
      initialStyling = {
        headerLevel: defaultStyling.headerLevel || 'h3',
        headerFontSize: defaultStyling.headerFontSize || 18,
        fontSize: defaultStyling.fontSize || 14,
        lineSpacing: defaultStyling.lineSpacing || 1.3,
        sectionSpacing: defaultStyling.sectionSpacing || 1,
        primaryFont: defaultStyling.primaryFont || 'Arial',
        secondaryFont: defaultStyling.secondaryFont || 'Arial'
      };
    }
    // Use current styling if available
    else if (currentStyling?.template) {
      initialStyling = {
        headerLevel: currentStyling.template.headerLevel || 'h3',
        headerFontSize: currentStyling.template.headerFontSize || 18,
        fontSize: currentStyling.template.fontSize || 14,
        lineSpacing: currentStyling.template.lineSpacing || 1.3,
        sectionSpacing: currentStyling.template.sectionSpacing || 1,
        primaryFont: currentStyling.template.primaryFont || 'Arial',
        secondaryFont: currentStyling.template.secondaryFont || 'Arial'
      };
    }

    setStyling(initialStyling);
    setOriginalStyling(initialStyling);
    setPendingStyling(initialStyling);

    // Initialize colors
    if (currentStyling?.template?.colors) {
      setCurrentColors(currentStyling.template.colors);
    } else {
      setCurrentColors({
        primary: '#3b82f6',
        secondary: '#6b7280',
        accent: '#0ea5e9',
        text: '#1f2937',
        background: '#ffffff'
      });
    }
  }, [currentStyling, defaultStyling]);

  // Check for changes when pending styling changes
  useEffect(() => {
    if (originalStyling && pendingStyling) {
      const changed = JSON.stringify(originalStyling) !== JSON.stringify(pendingStyling);
      setHasChanges(changed);
    }
  }, [originalStyling, pendingStyling]);

  // Prepare styling data in the correct format for backend
  const prepareStylingData = (stylingData) => {
    return {
      styling: {
        template: {
          headerLevel: stylingData.headerLevel,
          headerFontSize: stylingData.headerFontSize,
          fontSize: stylingData.fontSize,
          lineSpacing: stylingData.lineSpacing,
          sectionSpacing: stylingData.sectionSpacing,
          primaryFont: stylingData.primaryFont,
          secondaryFont: stylingData.secondaryFont
        }
      }
    };
  };

  // Handle styling changes (no real-time updates)
  const handleStylingChange = (key, value) => {
    const newPendingStyling = { ...pendingStyling, [key]: value };
    setPendingStyling(newPendingStyling);
    setStyling(newPendingStyling); // Update the display
  };

  // Apply changes
  const handleApply = async () => {
    if (!hasChanges) {
      toast.info('No changes to apply');
      return;
    }

    try {
      setUpdating(true);
      const stylingData = prepareStylingData(pendingStyling);
      const response = await resumeAPI.updateTemplateStyling(resumeId, stylingData);
      
      if (response.success) {
        // Update original styling to reflect applied changes
        setOriginalStyling(pendingStyling);
        setHasChanges(false);
        
        // Call the parent callback to update the preview
        if (onStylingUpdate) {
          onStylingUpdate(response.data.resume);
        }
        toast.success('Styling applied');
        
        // Close popup if it's open (mobile popup)
        if (onClose) {
          onClose();
        }
      } else {
        throw new Error(response.error || 'Failed to apply styling');
      }
    } catch (error) {
      console.error('Error applying template styling:', error);
      toast.error('Failed to apply template styling');
    } finally {
      setUpdating(false);
    }
  };

  // Cancel changes
  const handleCancel = () => {
    if (hasChanges) {
      setPendingStyling(originalStyling);
      setStyling(originalStyling);
      setHasChanges(false);
    }
  };

  // Handle color updates
  const handleColorsUpdate = (updatedResume) => {
    if (onStylingUpdate) {
      onStylingUpdate(updatedResume);
    }
    setCurrentColors(updatedResume.styling?.template?.colors);
  };

  // Toggle color customization
  const toggleColorCustomization = () => {
    setShowColorCustomization(!showColorCustomization);
  };

  // Reset to template defaults
  const handleReset = () => {
    if (!defaultStyling) {
      toast.info('No default styling available for this template');
      return;
    }

    const defaultValues = {
      headerLevel: defaultStyling.headerLevel || 'h3',
      headerFontSize: defaultStyling.headerFontSize || 18,
      fontSize: defaultStyling.fontSize || 14,
      lineSpacing: defaultStyling.lineSpacing || 1.3,
      sectionSpacing: defaultStyling.sectionSpacing || 1,
      primaryFont: defaultStyling.primaryFont || 'Arial',
      secondaryFont: defaultStyling.secondaryFont || 'Arial'
    };

    if(JSON.stringify(originalStyling) === JSON.stringify(defaultValues)) {
      return;
    }

    setPendingStyling(defaultValues);
    setStyling(defaultValues);
    setHasChanges(true);
    
    // Close the modal after reset
    if (onClose) {
      onClose();
    }
  };

  const headerLevels = [
    { value: 'h1', label: 'H1', icon: 'H1' },
    { value: 'h2', label: 'H2', icon: 'H2' },
    { value: 'h3', label: 'H3', icon: 'H3' },
    { value: 'h4', label: 'H4', icon: 'H4' },
    { value: 'h5', label: 'H5', icon: 'H5' }
  ];

  const fontOptions = [
    { value: 'Arial', label: 'Arial', fontFamily: 'Arial', description: 'Modern, simple, and widely accepted' },
    { value: 'Calibri', label: 'Calibri', fontFamily: 'Calibri', description: 'Default in Microsoft Word, very ATS-friendly' },
    { value: 'Times New Roman', label: 'Times New Roman', fontFamily: 'Times New Roman', description: 'Traditional, conservative, still widely supported' },
    { value: 'Verdana', label: 'Verdana', fontFamily: 'Verdana', description: 'Wide spacing, easy readability' },
    { value: 'Helvetica', label: 'Helvetica', fontFamily: 'Helvetica', description: 'Clean and professional (Mac-friendly)' },
    { value: 'Georgia', label: 'Georgia', fontFamily: 'Georgia', description: 'A serif alternative that remains ATS-safe' },
    { value: 'Cambria', label: 'Cambria', fontFamily: 'Cambria', description: 'Designed for on-screen readability, ATS-compatible' },
    { value: 'Garamond', label: 'Garamond', fontFamily: 'Garamond', description: 'Elegant but still ATS-readable' },
    { value: 'Trebuchet MS', label: 'Trebuchet MS', fontFamily: 'Trebuchet MS', description: 'Slightly more modern but still standard' },
    { value: 'Book Antiqua', label: 'Book Antiqua', fontFamily: 'Book Antiqua', description: 'A serif font that passes ATS scans reliably' },
  { "value": "Roboto", "label": "Roboto", "fontFamily": "'Roboto', sans-serif", "description": "Clean, modern, and highly readable; default on Android and Google products" },
  { "value": "Open Sans", "label": "Open Sans", "fontFamily": "'Open Sans', sans-serif", "description": "Friendly, neutral, and great for body text and interfaces" },
  { "value": "Lato", "label": "Lato", "fontFamily": "'Lato', sans-serif", "description": "Elegant and contemporary; balances warmth and professionalism" },
  { "value": "Montserrat", "label": "Montserrat", "fontFamily": "'Montserrat', sans-serif", "description": "Geometric and modern; ideal for headings and logos" },
  { "value": "Poppins", "label": "Poppins", "fontFamily": "'Poppins', sans-serif", "description": "Rounded, geometric sans-serif; excellent for UI and branding" },
  { "value": "Nunito", "label": "Nunito", "fontFamily": "'Nunito', sans-serif", "description": "Friendly and rounded font perfect for modern web designs" },
  { "value": "Raleway", "label": "Raleway", "fontFamily": "'Raleway', sans-serif", "description": "Thin and stylish; great for titles and minimalistic designs" },
  { "value": "Inter", "label": "Inter", "fontFamily": "'Inter', sans-serif", "description": "Designed for digital interfaces with excellent legibility" },
  { "value": "Source Sans Pro", "label": "Source Sans Pro", "fontFamily": "'Source Sans Pro', sans-serif", "description": "Adobe’s first open-source font; highly professional and clean" },
  { "value": "Ubuntu", "label": "Ubuntu", "fontFamily": "'Ubuntu', sans-serif", "description": "Modern, friendly, and distinctive; great for tech or startups" },
  { "value": "Merriweather", "label": "Merriweather", "fontFamily": "'Merriweather', serif", "description": "Readable serif font for professional and editorial content" },
  { "value": "Playfair Display", "label": "Playfair Display", "fontFamily": "'Playfair Display', serif", "description": "Classic and elegant serif; excellent for headings and luxury brands" },
  { "value": "Oswald", "label": "Oswald", "fontFamily": "'Oswald', sans-serif", "description": "Reworked classic gothic font for bold, impactful headings" },
  { "value": "Work Sans", "label": "Work Sans", "fontFamily": "'Work Sans', sans-serif", "description": "Optimized for on-screen text; clean and neutral" },
  { "value": "PT Sans", "label": "PT Sans", "fontFamily": "'PT Sans', sans-serif", "description": "Versatile sans-serif for multilingual content and UI" },
  { "value": "Quicksand", "label": "Quicksand", "fontFamily": "'Quicksand', sans-serif", "description": "Rounded, minimalist design ideal for modern and friendly UI" },
  { "value": "Noto Sans", "label": "Noto Sans", "fontFamily": "'Noto Sans', sans-serif", "description": "Universal font with broad language support and clean style" },
  { "value": "Rubik", "label": "Rubik", "fontFamily": "'Rubik', sans-serif", "description": "Slightly rounded corners give it a modern and approachable look" },
  { "value": "Josefin Sans", "label": "Josefin Sans", "fontFamily": "'Josefin Sans', sans-serif", "description": "Vintage geometric font perfect for creative headings" },
  { "value": "Manrope", "label": "Manrope", "fontFamily": "'Manrope', sans-serif", "description": "Modern sans-serif with elegant curves and excellent readability" }
];

  // With onClose the controls sit inside the preview page's Modal (small
  // screens), which already gives a title and a close button.
  const embedded = Boolean(onClose);
  const fieldLabel = 'block text-sm font-medium text-ink';

  const renderSlider = ({ key, label, min, max, step, parse, unit = '', minLabel, maxLabel }) => {
    const inputId = `${uid}-${key}`;
    return (
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={inputId} className={fieldLabel}>{label}</label>
          <span className="font-mono text-xs tabular-nums text-ink-2">{styling[key]}{unit}</span>
        </div>
        <input
          id={inputId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={styling[key]}
          onChange={(e) => handleStylingChange(key, parse(e.target.value))}
          disabled={updating}
          className="mt-2 w-full cursor-pointer accent-accent disabled:cursor-not-allowed disabled:opacity-50"
        />
        <div className="mt-0.5 flex justify-between font-mono text-[11px] tabular-nums text-ink-3" aria-hidden="true">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      </div>
    );
  };

  const renderFont = (key, label, placeholder) => {
    const labelId = `${uid}-${key}-label`;
    return (
      <div>
        <span id={labelId} className={fieldLabel}>{label}</span>
        <div className="mt-1.5">
          <CustomDropdown
            id={`${uid}-${key}`}
            aria-labelledby={labelId}
            options={fontOptions}
            value={styling[key]}
            onChange={(value) => handleStylingChange(key, value)}
            placeholder={placeholder}
            disabled={updating}
            className="w-full font-dropdown-small"
            showFontStyles={true}
            style={{
              fontSize: '12px',
              minHeight: '32px'
            }}
          />
        </div>
        <p className="mt-1 text-xs text-ink-3">
          {fontOptions.find(font => font.value === styling[key])?.description}
        </p>
      </div>
    );
  };

  return (
    <div className={embedded ? '' : 'rounded-panel border border-line bg-surface p-5 shadow-card'}>
      {/* Header */}
      {!embedded && (
        <div className="mb-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">Design</p>
          <h3 className="mt-1 text-base font-semibold text-ink">Template styling</h3>
        </div>
      )}

      {/* Color customization */}
      <div className={`border-line ${embedded ? 'border-b pb-4' : 'border-y py-3'}`}>
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-medium text-ink">Colors</h4>
          <Button
            variant="ghost"
            size="sm"
            icon={PaintBrushIcon}
            onClick={toggleColorCustomization}
            aria-expanded={showColorCustomization}
            className="-mr-2"
          >
            {showColorCustomization ? 'Hide colors' : 'Customize'}
          </Button>
        </div>

        {showColorCustomization && (
          <div className="mt-3 rounded-card border border-line bg-canvas p-3">
            <ColorCustomization
              resumeId={resumeId}
              currentColors={currentColors}
              onColorsUpdate={handleColorsUpdate}
              onClose={() => {
                setShowColorCustomization(false);
                // If this is in a mobile modal, close the entire modal after applying colors
                if (onClose) {
                  onClose();
                }
              }}
              disabled={updating}
              templateDefaultColors={defaultStyling?.colors}
            />
          </div>
        )}
      </div>

      {/* Controls - hidden while color customization is open */}
      {!showColorCustomization && (
        <div className="mt-4 space-y-5">
          {/* Header level */}
          <div>
            <span id={`${uid}-headerLevel-label`} className={fieldLabel}>Header level</span>
            <div role="group" aria-labelledby={`${uid}-headerLevel-label`} className="mt-1.5 grid grid-cols-5 gap-1">
              {headerLevels.map((level) => {
                const active = styling.headerLevel === level.value;
                return (
                  <button
                    key={level.value}
                    type="button"
                    onClick={() => handleStylingChange('headerLevel', level.value)}
                    disabled={updating}
                    aria-pressed={active}
                    className={`h-9 rounded-control border text-xs font-medium transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50 ${
                      active
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line-strong bg-surface text-ink-2 hover:bg-raised hover:text-ink'
                    }`}
                  >
                    {level.icon}
                  </button>
                );
              })}
            </div>
          </div>

          {renderFont('primaryFont', 'Primary font', 'Select primary font')}
          {renderFont('secondaryFont', 'Secondary font', 'Select secondary font')}

          {/* Font sizes */}
          <div className="grid grid-cols-2 gap-4">
            {renderSlider({ key: 'headerFontSize', label: 'Header size', min: 12, max: 24, parse: (v) => parseInt(v), unit: 'px', minLabel: '12', maxLabel: '24' })}
            {renderSlider({ key: 'fontSize', label: 'Content size', min: 12, max: 18, parse: (v) => parseInt(v), unit: 'px', minLabel: '12', maxLabel: '18' })}
          </div>

          {/* Spacing */}
          <div className="grid grid-cols-2 gap-4">
            {renderSlider({ key: 'lineSpacing', label: 'Line spacing', min: 1, max: 3, step: 0.1, parse: (v) => parseFloat(v), minLabel: '1.0', maxLabel: '3.0' })}
            {renderSlider({ key: 'sectionSpacing', label: 'Section spacing', min: 1, max: 5, step: 0.1, parse: (v) => parseFloat(v), minLabel: '1.0', maxLabel: '5.0' })}
          </div>
        </div>
      )}

      {/* Actions - hidden while color customization is open */}
      {!showColorCustomization && (
        <div className="mt-6 space-y-2">
          <Button
            variant="primary"
            icon={CheckIcon}
            onClick={handleApply}
            disabled={!hasChanges}
            loading={updating}
            className="w-full"
          >
            {updating ? 'Applying' : 'Apply changes'}
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <Button
              variant="ghost"
              size="sm"
              icon={XMarkIcon}
              onClick={handleCancel}
              disabled={updating || !hasChanges}
              className="-ml-2"
            >
              Clear changes
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={ArrowPathIcon}
              onClick={handleReset}
              disabled={updating || !defaultStyling}
              className="-mr-2"
            >
              Reset to defaults
            </Button>
          </div>
        </div>
      )}

      {/* Status */}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-3" aria-live="polite">
        <InformationCircleIcon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
        {hasChanges ? 'You have changes that are not applied yet' : 'No changes to apply'}
      </p>

      <style jsx="true">{`
        /* Small font dropdown styles */
        .font-dropdown-small .dropdown-trigger {
          padding: 8px 12px;
          font-size: 12px;
          min-height: 32px;
        }
        .font-dropdown-small .dropdown-option {
          padding: 8px 12px;
          font-size: 12px;
        }
        .font-dropdown-small .dropdown-value {
          font-size: 12px;
        }
        .font-dropdown-small .dropdown-icon {
          width: 16px;
          height: 16px;
        }
      `}</style>
    </div>
  );
};

export default TemplateStylingControls;