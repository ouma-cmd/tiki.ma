import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { DatePicker } from '../DatePicker';
import { useReservation } from '../../store';

export const PropertySearchBar = ({
  destinationQuery = '',
  setDestinationQuery,
  searchGuests = 0,
  setSearchGuests,
  onSearchSubmit,
}) => {
  const routerNavigate = useNavigate();

  const {
    arrivalDate,
    departureDate,
    guestsCount,
    setArrivalDate,
    setDepartureDate,
    setGuestsCount,
  } = useReservation();

  const initialGuestsNum = parseInt(guestsCount, 10) || searchGuests || 2;
  const [adults, setAdults] = useState(Math.max(1, initialGuestsNum));
  const [childrenCount, setChildrenCount] = useState(0);
  const [isTravelersOpen, setIsTravelersOpen] = useState(false);

  const travelersContainerRef = useRef(null);

  const updateGuests = (newAdults, newChildren) => {
    const total = newAdults + newChildren;
    setAdults(newAdults);
    setChildrenCount(newChildren);
    if (setSearchGuests) setSearchGuests(total);
    setGuestsCount(`${total} voyageur${total > 1 ? 's' : ''}`);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (travelersContainerRef.current && !travelersContainerRef.current.contains(event.target)) {
        setIsTravelersOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const handleFormSearch = (e) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit();
    } else {
      const q = destinationQuery ? `q=${encodeURIComponent(destinationQuery)}` : '';
      const g = searchGuests > 0 ? `guests=${searchGuests}` : '';
      const qs = [q, g].filter(Boolean).join('&');
      routerNavigate(qs ? `/search?${qs}` : '/search');
    }
  };

  return (
    <form className="sb" onSubmit={handleFormSearch}>
      <label>
        Destination
        <input
          id="q"
          value={destinationQuery}
          onChange={(e) => setDestinationQuery && setDestinationQuery(e.target.value)}
          placeholder="Rechercher une destination"
        />
      </label>

      <label style={{ position: 'relative' }}>
        Dates
        <DatePicker
          variant="search"
          isRange={true}
          startDate={arrivalDate}
          endDate={departureDate}
          onChangeRange={({ startDate, endDate }) => {
            if (startDate) setArrivalDate(startDate);
            if (endDate) setDepartureDate(endDate);
          }}
          placeholder="Quand ? (De ... À ...)"
        />
      </label>

      <label
        style={{ position: 'relative', cursor: 'pointer' }}
        ref={travelersContainerRef}
        onClick={() => setIsTravelersOpen(!isTravelersOpen)}
      >
        Voyageurs
        <div
          id="qg"
          className={`travelers-trigger ${(adults + childrenCount) > 0 ? 'has-value' : ''}`}
          style={{
            fontSize: '15px',
            color: (adults + childrenCount) > 0 ? 'var(--t)' : 'var(--m)',
            fontWeight: (adults + childrenCount) > 0 ? 600 : 400,
            marginTop: '2px',
          }}
        >
          {adults + childrenCount > 0
            ? `${adults + childrenCount} voyageur${adults + childrenCount > 1 ? 's' : ''}`
            : 'Ajouter des voyageurs'}
        </div>

        {isTravelersOpen && (
          <div
            className="travelers-popover"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="travelers-row">
              <div className="travelers-info">
                <b>Adultes</b>
                <span>13 ans et plus</span>
              </div>
              <div className="stepper-controls">
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={adults <= 1}
                  onClick={() => updateGuests(adults - 1, childrenCount)}
                  aria-label="Diminuer adultes"
                >
                  –
                </button>
                <span className="stepper-count">{adults}</span>
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={adults >= 16}
                  onClick={() => updateGuests(adults + 1, childrenCount)}
                  aria-label="Augmenter adultes"
                >
                  +
                </button>
              </div>
            </div>

            <div className="travelers-row">
              <div className="travelers-info">
                <b>Enfants</b>
                <span>2 à 12 ans</span>
              </div>
              <div className="stepper-controls">
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={childrenCount <= 0}
                  onClick={() => updateGuests(adults, childrenCount - 1)}
                  aria-label="Diminuer enfants"
                >
                  –
                </button>
                <span className="stepper-count">{childrenCount}</span>
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={childrenCount >= 10}
                  onClick={() => updateGuests(adults, childrenCount + 1)}
                  aria-label="Augmenter enfants"
                >
                  +
                </button>
              </div>
            </div>

            <div className="travelers-footer">
              <span style={{ fontSize: '13px', color: 'var(--m)' }}>
                Total : <b>{adults + childrenCount}</b>
              </span>
              <button
                type="button"
                className="travelers-done-btn"
                onClick={() => setIsTravelersOpen(false)}
              >
                OK
              </button>
            </div>
          </div>
        )}
      </label>

      <button className="go" aria-label="Rechercher" type="submit">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.3-4.3" />
        </svg>
      </button>
    </form>
  );
};
