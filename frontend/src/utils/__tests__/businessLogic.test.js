import { describe, it, expect } from 'vitest';
import { validateMoroccanPlate, calculateCarBookingPricing } from '../bookingMath';
import { extractApiError } from '../apiError';
import { formatPropertyImageUrl, formatCarImageUrl, DEFAULT_CAR_FALLBACK } from '../imageHelper';

describe('Validation immatriculation marocaine', () => {
  it('accepte un format marocain valide (12345 - A - 67)', () => {
    const res = validateMoroccanPlate('12345', 'a', '67');
    expect(res.valid).toBe(true);
    expect(res.formatted).toBe('12345-A-67');
    expect(res.error).toBe('');
  });

  it('rejette un format incomplet ou avec code ville 0', () => {
    expect(validateMoroccanPlate('', 'A', '26').valid).toBe(false);
    expect(validateMoroccanPlate('12345', '1', '26').valid).toBe(false);
    expect(validateMoroccanPlate('12345', 'A', '0').valid).toBe(false);
    expect(validateMoroccanPlate('12345', 'A', '').valid).toBe(false);
  });
});

describe('Calculs de réservation automobile', () => {
  it('calcule correctement une location standard de 3 jours sans remise', () => {
    const res = calculateCarBookingPricing({
      pickupDate: '2026-12-10',
      returnDate: '2026-12-13',
      pricePerDay: 500,
    });
    expect(res.days).toBe(3);
    expect(res.discountPct).toBe(0);
    expect(res.basePrice).toBe(1500);
    expect(res.serviceFee).toBe(120); // 8%
    expect(res.tva).toBe(162); // 10% de (1500 + 120)
    expect(res.totalPrice).toBe(1782);
  });

  it('applique la remise 7+ jours (10%) et 14+ jours (20%)', () => {
    const r7 = calculateCarBookingPricing({
      pickupDate: '2026-12-01',
      returnDate: '2026-12-08',
      pricePerDay: 500,
    });
    expect(r7.days).toBe(7);
    expect(r7.discountPct).toBe(10);
    expect(r7.effectivePricePerDay).toBe(450);

    const r14 = calculateCarBookingPricing({
      pickupDate: '2026-12-01',
      returnDate: '2026-12-15',
      pricePerDay: 500,
    });
    expect(r14.days).toBe(14);
    expect(r14.discountPct).toBe(20);
    expect(r14.effectivePricePerDay).toBe(400);
  });

  it('garantit au minimum 1 jour pour une location le jour même', () => {
    const res = calculateCarBookingPricing({
      pickupDate: '2026-12-10',
      returnDate: '2026-12-10',
      pricePerDay: 400,
    });
    expect(res.days).toBe(1);
    expect(res.basePrice).toBe(400);
  });
});

describe('Extraction erreurs API & Résolution URLs images', () => {
  it('extrait le message Laravel ou la première erreur de validation', () => {
    expect(
      extractApiError({ response: { data: { message: 'Annonce en attente' } } })
    ).toBe('Annonce en attente');
    expect(
      extractApiError({ response: { data: { errors: { plate: ['Plaque invalide'] } } } })
    ).toBe('Plaque invalide');
    expect(extractApiError(null, 'Fallback')).toBe('Fallback');
  });

  it('résout /storage/... vers le backend et préserve les URLs complètes', () => {
    expect(formatPropertyImageUrl('/storage/properties/1/cover.jpg')).toMatch(/\/storage\/properties\/1\/cover\.jpg$/);
    expect(formatPropertyImageUrl('https://cdn.example.com/photo.jpg')).toBe('https://cdn.example.com/photo.jpg');
    expect(formatPropertyImageUrl(null)).toBeNull();
    expect(formatCarImageUrl(null)).toBe(DEFAULT_CAR_FALLBACK);
  });
});
