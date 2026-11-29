import React from 'react';
import { ChevronDown, CheckCircle2, RotateCcw } from 'lucide-react';

export interface FilterDropdownOption {
  value: string;
  label: string;
}

export interface FilterDropdownProps {
  icon?: React.ReactNode;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: (string | FilterDropdownOption)[];
  allOptionLabel?: string;
  allOptionValue?: string;
  className?: string;
  maxSelectWidthClass?: string;
  id?: string;
}

/**
 * FilterDropdown
 * Clean, robust custom-styled dropdown pill with:
 * - Proper horizontal padding & guaranteed right clearance (never collides with chevron)
 * - Text ellipsis truncation for long brand/option names
 * - Balanced label and value typography
 * - Responsive adaptive max width
 * - Unified height and border radius
 */
export const FilterDropdown: React.FC<FilterDropdownProps> = ({
  icon,
  label,
  value,
  onChange,
  options,
  allOptionLabel,
  allOptionValue = 'all',
  className = '',
  maxSelectWidthClass = 'max-w-[95px] sm:max-w-[125px] md:max-w-[155px]',
  id
}) => {
  // Find current label for tooltip / accessibility
  const currentOption = options.find((opt) => {
    const val = typeof opt === 'string' ? opt : opt.value;
    return val === value;
  });
  const currentLabel =
    value === allOptionValue
      ? allOptionLabel || 'All'
      : currentOption
      ? typeof currentOption === 'string'
        ? currentOption
        : currentOption.label
      : value;

  return (
    <div
      title={`${label} ${currentLabel}`}
      className={`group relative inline-flex items-center h-8 sm:h-8.5 bg-slate-50 hover:bg-slate-100/90 border border-slate-200/90 hover:border-slate-300 rounded-xl px-2.5 transition-all focus-within:ring-2 focus-within:ring-amber-400/30 focus-within:border-amber-400 shrink-0 min-w-0 ${className}`}
    >
      {icon && (
        <span className="text-slate-400 group-hover:text-slate-600 shrink-0 flex items-center mr-1.5 transition-colors">
          {icon}
        </span>
      )}
      <span className="font-semibold text-slate-500 shrink-0 select-none text-[11px] sm:text-xs mr-1">
        {label}
      </span>
      <div className="relative inline-flex items-center min-w-0 max-w-full">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{
            WebkitAppearance: 'none',
            MozAppearance: 'none',
            appearance: 'none',
            backgroundImage: 'none',
            paddingRight: '1.35rem', // Guarantees text never touches or clips under chevron
            textOverflow: 'ellipsis'
          }}
          className={`bg-transparent bg-none font-bold text-slate-800 text-[11px] sm:text-xs focus:outline-none cursor-pointer appearance-none border-0 p-0 m-0 ${maxSelectWidthClass} truncate leading-tight focus:ring-0`}
        >
          {allOptionLabel && (
            <option value={allOptionValue} className="text-slate-800 font-medium py-1">
              {allOptionLabel}
            </option>
          )}
          {options.map((opt) => {
            const val = typeof opt === 'string' ? opt : opt.value;
            const lbl = typeof opt === 'string' ? opt : opt.label;
            return (
              <option key={val} value={val} className="text-slate-800 font-medium py-1">
                {lbl}
              </option>
            );
          })}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 shrink-0 transition-colors" />
      </div>
    </div>
  );
};

export interface FilterTogglePillProps {
  label: string;
  isActive: boolean;
  onToggle: () => void;
  icon?: React.ReactNode;
  activeColorClass?: string;
  className?: string;
}

/**
 * FilterTogglePill
 * Interactive toggle filter pill (e.g., In-Stock Only).
 * Matches the unified height and border radius of dropdowns.
 */
export const FilterTogglePill: React.FC<FilterTogglePillProps> = ({
  label,
  isActive,
  onToggle,
  icon,
  activeColorClass = 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-1 ring-emerald-300',
  className = ''
}) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`inline-flex items-center h-8 sm:h-8.5 gap-1.5 px-3 rounded-xl border font-bold text-[11px] sm:text-xs transition-all cursor-pointer shrink-0 select-none ${
        isActive
          ? activeColorClass
          : 'bg-slate-50 text-slate-700 border-slate-200/90 hover:bg-slate-100 hover:border-slate-300'
      } ${className}`}
    >
      {icon ? (
        icon
      ) : (
        <CheckCircle2
          className={`w-3.5 h-3.5 shrink-0 transition-colors ${isActive ? 'text-emerald-600' : 'text-slate-400'}`}
        />
      )}
      <span>{label}</span>
    </button>
  );
};

export interface FilterResetButtonProps {
  onReset: () => void;
  label?: string;
  className?: string;
  withDivider?: boolean;
}

/**
 * FilterResetButton
 * Distinct, independently clickable reset action with:
 * - Clear left margin & optional subtle vertical divider so it never jams into dropdowns
 * - Standalone hover and active state
 * - Consistent button height and border radius
 */
export const FilterResetButton: React.FC<FilterResetButtonProps> = ({
  onReset,
  label = 'Reset',
  className = '',
  withDivider = true
}) => {
  return (
    <div className={`inline-flex items-center shrink-0 ${withDivider ? 'pl-2 sm:pl-2.5 ml-0.5 sm:ml-1 border-l border-slate-200' : ''}`}>
      <button
        type="button"
        onClick={onReset}
        className={`group inline-flex items-center h-8 sm:h-8.5 gap-1.5 px-2.5 rounded-xl border border-slate-200/90 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-700 font-bold text-[11px] sm:text-xs transition-all cursor-pointer shrink-0 shadow-2xs select-none active:scale-95 ${className}`}
        title="Reset all filters"
      >
        <RotateCcw className="w-3 h-3 shrink-0 text-slate-400 group-hover:text-rose-600 transition-colors" />
        <span>{label}</span>
      </button>
    </div>
  );
};

export interface SortDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: FilterDropdownOption[];
  label?: string;
  className?: string;
}

/**
 * SortDropdown
 * Custom sort selector formatted to align seamlessly with filter toolbars.
 */
export const SortDropdown: React.FC<SortDropdownProps> = ({
  value,
  onChange,
  options,
  label = 'Sort by:',
  className = ''
}) => {
  return (
    <div
      className={`group relative inline-flex items-center h-8 sm:h-8.5 bg-slate-50 hover:bg-slate-100/90 border border-slate-200/90 hover:border-slate-300 rounded-xl px-2.5 transition-all focus-within:ring-2 focus-within:ring-amber-400/30 focus-within:border-amber-400 shrink-0 min-w-0 ${className}`}
    >
      <span className="font-semibold text-slate-500 shrink-0 select-none text-[11px] sm:text-xs mr-1">
        {label}
      </span>
      <div className="relative inline-flex items-center min-w-0">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{
            WebkitAppearance: 'none',
            MozAppearance: 'none',
            appearance: 'none',
            backgroundImage: 'none',
            paddingRight: '1.35rem', // Guarantees text never clips under chevron
            textOverflow: 'ellipsis'
          }}
          className="bg-transparent bg-none font-bold text-slate-800 text-[11px] sm:text-xs focus:outline-none cursor-pointer appearance-none border-0 p-0 m-0 max-w-[110px] sm:max-w-[145px] truncate leading-tight focus:ring-0"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="text-slate-800 font-medium py-1">
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 shrink-0 transition-colors" />
      </div>
    </div>
  );
};

export interface FilterToolbarProps {
  children?: React.ReactNode;
  filters?: React.ReactNode;
  sort?: React.ReactNode;
  className?: string;
}

/**
 * FilterToolbar
 * Responsive flex container that organizes filters and sort controls:
 * - Desktop: Aligned in a single horizontal row with justify-between
 * - Tablet: Clean wrapping without horizontal scroll or control clipping
 * - Mobile: Controlled wrapping with consistent spacing, alignment, and matching heights
 */
export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  children,
  filters,
  sort,
  className = ''
}) => {
  return (
    <div
      className={`bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200/90 shadow-2xs mb-6 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3 min-w-0 ${className}`}
    >
      {children ? (
        children
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs min-w-0 flex-1">
            {filters}
          </div>
          {sort && (
            <div className="flex items-center gap-2 text-xs shrink-0 self-start md:self-auto min-w-0 pt-0.5 md:pt-0">
              {sort}
            </div>
          )}
        </>
      )}
    </div>
  );
};
