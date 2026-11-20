import React, { useState, useRef, useEffect } from 'react';

const WEEKDAYS = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'];
const MONTHS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

export const DatePicker = ({
  value,
  onChange,
  isRange = false,
  startDate = '',
  endDate = '',
  onChangeRange,
  placeholder = 'Quand ?',
  minDate = new Date().toISOString().split('T')[0],
  maxDate,
  label,
  variant = 'default', // 'search', 'cell', 'default'
  align,
  className = '',
  id,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Range temporary state for smooth selection
  const [tempStart, setTempStart] = useState(startDate);
  const [tempEnd, setTempEnd] = useState(endDate);
  const [hoverDate, setHoverDate] = useState(null);

  // Keep internal range in sync with props
  useEffect(() => {
    if (isRange) {
      setTempStart(startDate);
      setTempEnd(endDate);
    }
  }, [isRange, startDate, endDate]);

  // Parse current selected date or fallback to today
  const baseDateStr = isRange ? (startDate || tempStart) : value;
  const selectedDate = baseDateStr ? new Date(baseDateStr + 'T00:00:00') : null;
  const initialView = selectedDate || new Date();

  const [viewYear, setViewYear] = useState(initialView.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialView.getMonth());

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync view when value/startDate changes
  useEffect(() => {
    const targetVal = isRange ? startDate : value;
    if (targetVal) {
      const d = new Date(targetVal + 'T00:00:00');
      if (!isNaN(d.getTime())) {
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }
    }
  }, [value, startDate, isRange]);

  const prevMonth = (e) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = (e) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Generate calendar days for the current viewMonth
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  // Convert Sunday-first (0) to Monday-first (0..6)
  let startingDay = firstDayOfMonth.getDay() - 1;
  if (startingDay === -1) startingDay = 6;

  const todayStr = new Date().toISOString().split('T')[0];

  const handleSelectDay = (dayNum) => {
    const m = String(viewMonth + 1).padStart(2, '0');
    const d = String(dayNum).padStart(2, '0');
    const dateStr = `${viewYear}-${m}-${d}`;

    if (isRange) {
      if (!tempStart || (tempStart && tempEnd)) {
        // Start new range
        setTempStart(dateStr);
        setTempEnd('');
        if (onChangeRange) {
          onChangeRange({ startDate: dateStr, endDate: '' });
        }
      } else if (tempStart && !tempEnd) {
        if (dateStr >= tempStart) {
          // Complete range
          setTempEnd(dateStr);
          if (onChangeRange) {
            onChangeRange({ startDate: tempStart, endDate: dateStr });
          }
          if (onChange) {
            onChange(`${tempStart} – ${dateStr}`);
          }
          setTimeout(() => setIsOpen(false), 250);
        } else {
          // User clicked earlier date, reset start
          setTempStart(dateStr);
          setTempEnd('');
          if (onChangeRange) {
            onChangeRange({ startDate: dateStr, endDate: '' });
          }
        }
      }
    } else {
      // Single date mode
      if (onChange) onChange(dateStr);
      setIsOpen(false);
    }
  };

  // Format date for display
  const formatDisplay = (val) => {
    if (!val) return '';
    const parts = val.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    const d = new Date(val + 'T00:00:00');
    if (isNaN(d.getTime())) return val;
    return d.toLocaleDateString('fr-FR');
  };

  const formatSearchDisplay = (val) => {
    if (!val) return '';
    const d = new Date(val + 'T00:00:00');
    if (isNaN(d.getTime())) return val;
    return d.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  // Calculate range display text
  const getRangeDisplayText = () => {
    const activeStart = tempStart || startDate;
    const activeEnd = tempEnd || endDate;

    if (activeStart && activeEnd) {
      return `${formatSearchDisplay(activeStart)} – ${formatSearchDisplay(activeEnd)}`;
    }
    if (activeStart) {
      return `Du ${formatSearchDisplay(activeStart)} au ...`;
    }
    return placeholder;
  };

  const displayText = isRange
    ? getRangeDisplayText()
    : (value ? formatSearchDisplay(value) : placeholder);

  const hasValue = isRange ? Boolean(tempStart || startDate) : Boolean(value);
  const isAlignRight = align === 'right' || (!align && (label === 'Départ' || label === 'Fin'));

  return (
    <div
      className={`tiki-datepicker variant-${variant} ${className}`}
      ref={containerRef}
    >
      {/* Trigger button according to variant */}
      {variant === 'cell' ? (
        <button
          type="button"
          id={id}
          className={`dp-cell-trigger ${isOpen ? 'active' : ''}`}
          onClick={() => setIsOpen(!isOpen)}
          aria-label={label ? `${label} : ${value ? formatDisplay(value) : 'choisir'}` : 'Choisir date'}
        >
          {label && <span className="dp-cell-label">{label}</span>}
          <div className="dp-cell-value-row">
            <span className={`dp-cell-value ${!hasValue ? 'empty' : ''}`}>
              {hasValue ? (isRange ? displayText : formatDisplay(value)) : 'JJ/MM/AAAA'}
            </span>
            <svg
              className="dp-calendar-icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="3" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </div>
        </button>
      ) : variant === 'search' ? (
        <button
          type="button"
          id={id}
          className={`dp-search-trigger ${isOpen ? 'active' : ''}`}
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Dates de séjour"
        >
          <span className={`dp-search-text ${hasValue ? 'has-value' : ''}`}>
            {displayText}
          </span>
        </button>
      ) : (
        <button
          type="button"
          id={id}
          className={`dp-trigger ${isOpen ? 'active' : ''}`}
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Sélectionner une date"
        >
          <svg
            className="dp-icon"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="18" rx="3" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span style={{ color: hasValue ? 'var(--t)' : 'var(--m)', fontWeight: hasValue ? 600 : 400 }}>
            {displayText}
          </span>
        </button>
      )}

      {/* Popover Calendar */}
      {isOpen && (
        <div
          className={`dp-popover ${isAlignRight ? 'align-right' : ''}`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Subtitle helper in range mode */}
          {isRange && (
            <div
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--r)',
                marginBottom: '10px',
                padding: '4px 8px',
                background: '#e8eefe',
                borderRadius: '8px',
                textAlign: 'center',
              }}
            >
              {!tempStart
                ? '1. Cliquez sur la date de début'
                : !tempEnd
                ? '2. Cliquez sur la date de fin'
                : 'Période sélectionnée (Du ... Au ...)'}
            </div>
          )}

          {/* Header Month / Year Navigation */}
          <div className="dp-header">
            <button
              type="button"
              className="dp-header-btn"
              onClick={prevMonth}
              aria-label="Mois précédent"
              title="Mois précédent"
            >
              ‹
            </button>
            <b>
              {MONTHS[viewMonth]} {viewYear}
            </b>
            <button
              type="button"
              className="dp-header-btn"
              onClick={nextMonth}
              aria-label="Mois suivant"
              title="Mois suivant"
            >
              ›
            </button>
          </div>

          {/* Weekday headers */}
          <div className="dp-weekdays">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="dp-days">
            {Array.from({ length: startingDay }).map((_, i) => (
              <span key={`empty-${i}`} className="dp-empty-cell" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const m = String(viewMonth + 1).padStart(2, '0');
              const d = String(dayNum).padStart(2, '0');
              const dateStr = `${viewYear}-${m}-${d}`;

              const isToday = todayStr === dateStr;
              const isDisabled =
                (minDate && dateStr < minDate) || (maxDate && dateStr > maxDate);

              let isSelected = false;
              let isRangeStart = false;
              let isRangeEnd = false;
              let isInRange = false;
              let isPreviewRange = false;

              if (isRange) {
                const s = tempStart || startDate;
                const e = tempEnd || endDate;
                if (s && dateStr === s) isRangeStart = true;
                if (e && dateStr === e) isRangeEnd = true;
                if (isRangeStart || isRangeEnd) isSelected = true;

                if (s && e && dateStr > s && dateStr < e) {
                  isInRange = true;
                } else if (s && !e && hoverDate && hoverDate > s && dateStr > s && dateStr <= hoverDate) {
                  isPreviewRange = true;
                }
              } else {
                isSelected = value === dateStr;
              }

              return (
                <button
                  key={dayNum}
                  type="button"
                  disabled={isDisabled}
                  onMouseEnter={() => isRange && !tempEnd && setHoverDate(dateStr)}
                  onMouseLeave={() => isRange && setHoverDate(null)}
                  className={`dp-day ${isSelected ? 'selected' : ''} ${isRangeStart ? 'range-start' : ''} ${
                    isRangeEnd ? 'range-end' : ''
                  } ${isInRange ? 'in-range' : ''} ${isPreviewRange ? 'in-range in-range-preview' : ''} ${
                    isToday ? 'today' : ''
                  } ${isDisabled ? 'disabled' : ''}`}
                  onClick={() => !isDisabled && handleSelectDay(dayNum)}
                  title={`${dayNum} ${MONTHS[viewMonth]} ${viewYear}`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>

          {/* Quick Action Footer */}
          <div className="dp-footer">
            <button
              type="button"
              className="dp-clear"
              onClick={() => {
                if (isRange) {
                  setTempStart('');
                  setTempEnd('');
                  if (onChangeRange) onChangeRange({ startDate: '', endDate: '' });
                  if (onChange) onChange('');
                } else {
                  if (onChange) onChange('');
                  setIsOpen(false);
                }
              }}
            >
              Effacer
            </button>

            {isRange ? (
              <button
                type="button"
                className="dp-today-btn"
                style={{ fontWeight: 700 }}
                onClick={() => {
                  if (tempStart && tempEnd && tempStart > tempEnd) {
                    const s = tempEnd;
                    const e = tempStart;
                    setTempStart(s);
                    setTempEnd(e);
                    if (onChangeRange) onChangeRange({ startDate: s, endDate: e });
                  }
                  setIsOpen(false);
                }}
              >
                Appliquer
              </button>
            ) : (
              <button
                type="button"
                className="dp-today-btn"
                onClick={() => {
                  if (onChange) onChange(todayStr);
                  setIsOpen(false);
                }}
              >
                Aujourd’hui
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
