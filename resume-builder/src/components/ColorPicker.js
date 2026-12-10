import React, { useState, useEffect } from 'react';
import { SwatchIcon } from '@heroicons/react/24/outline';
import { SketchPicker } from 'react-color';

// react-color takes inline styles, so the theme tokens go in as CSS variables.
// Its hex/RGB fields ignore this prop and are themed in index.css instead.
const PICKER_STYLES = {
  default: {
    picker: {
      boxShadow: 'none',
      boxSizing: 'border-box',
      background: 'rgb(var(--c-surface))',
      border: '1px solid rgb(var(--c-line-strong))',
      borderRadius: '0.5rem',
      width: '100%'
    }
  }
};

// Checkerboard shown when no colour is set.
const EMPTY_SWATCH =
  'linear-gradient(45deg, #f3f4f6 25%, transparent 25%), linear-gradient(-45deg, #f3f4f6 25%, transparent 25%), ' +
  'linear-gradient(45deg, transparent 75%, #f3f4f6 75%), linear-gradient(-45deg, transparent 75%, #f3f4f6 75%)';

const Swatch = ({ value }) => (
  <div
    className="h-4 w-4 rounded border border-line-strong"
    style={{
      backgroundColor: value || 'transparent',
      backgroundImage: value ? 'none' : EMPTY_SWATCH,
      backgroundSize: '8px 8px',
      backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px'
    }}
  />
);

const ColorPicker = ({
  label,
  value,
  onChange,
  disabled = false,
  className = '',
  compact = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tempValue, setTempValue] = useState(value);

  // Sync tempValue with value prop when it changes
  useEffect(() => {
    setTempValue(value);
  }, [value]);

  const colorName = value ? 'Custom Color' : 'No color selected';

  const handleApply = () => {
    onChange(tempValue);
    setIsOpen(false);
  };

  const handleReset = () => {
    setTempValue(value);
    setIsOpen(false);
  };

  const panel = isOpen && (
    <div className="mt-2 space-y-3">
      <SketchPicker
        color={tempValue || '#000000'}
        onChange={(color) => setTempValue(color.hex)}
        disableAlpha={true}
        width="100%"
        styles={PICKER_STYLES}
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleApply}
          disabled={disabled}
          className="flex-1 px-3 py-2 text-sm font-medium bg-accent text-accent-fg rounded-control hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={handleReset}
          disabled={disabled}
          className="flex-1 px-3 py-2 text-sm font-medium bg-raised text-ink rounded-control hover:bg-line focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        >
          Reset
        </button>
      </div>
    </div>
  );

  if (compact) {
    return (
      <div className={`relative ${className}`}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          disabled={disabled}
          className="flex items-center space-x-2 px-2 py-1 border border-line-strong rounded-control bg-surface text-sm hover:border-ink-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Swatch value={value} />
          <span className="text-ink-2">{colorName}</span>
        </button>
        {panel}
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {label && (
        <label className="text-sm font-medium text-ink-2 mb-1 block">
          {label}
        </label>
      )}
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          disabled={disabled}
          className={`
            w-full flex items-center justify-between px-3 py-2 border border-line-strong rounded-control
            bg-surface text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent
            ${disabled ? 'bg-raised text-ink-3 cursor-not-allowed' : 'hover:border-ink-3'}
          `}
        >
          <div className="flex items-center space-x-2">
            <Swatch value={value} />
            <span className="text-ink">{colorName}</span>
          </div>
          <SwatchIcon className="w-4 h-4 text-ink-3" />
        </button>
        {panel}
      </div>
    </div>
  );
};

export default ColorPicker;
