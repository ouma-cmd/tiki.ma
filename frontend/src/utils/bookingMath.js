/**
 * Validation stricte du format d'immatriculation marocaine : 12345 - A - 67
 */
export function validateMoroccanPlate(part1, part2, part3) {
  const p1 = String(part1 || '').trim();
  const p2 = String(part2 || '').trim().toUpperCase();
  const p3 = String(part3 || '').trim();
  const valid = /^\d{1,6}$/.test(p1) && /^[A-Z]$/.test(p2) && /^\d{1,2}$/.test(p3) && Number(p3) >= 1;
  return {
    valid,
    formatted: valid ? `${p1}-${p2}-${p3}` : '',
    error: valid
      ? ''
      : "Format d'immatriculation invalide. Attendu : chiffres - lettre - code ville (ex: 12345 - A - 67).",
  };
}

/**
 * Calcul des jours et de la tarification d'une location de véhicule
 */
export function calculateCarBookingPricing({
  pickupDate,
  returnDate,
  pricePerDay = 450,
  discount7Days = 10,
  discount14Days = 20,
}) {
  let days = 1;
  if (pickupDate && returnDate) {
    const start = new Date(pickupDate);
    const end = new Date(returnDate);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
      days = Math.max(1, diff || 1);
    }
  }

  const discountPct = days >= 14 ? Number(discount14Days) : days >= 7 ? Number(discount7Days) : 0;
  const effectivePricePerDay =
    discountPct > 0 ? Math.round(Number(pricePerDay) * (1 - discountPct / 100)) : Number(pricePerDay);
  const basePrice = effectivePricePerDay * days;
  const serviceFee = Math.round(basePrice * 0.08);
  const tva = Math.round((basePrice + serviceFee) * 0.1);
  const totalPrice = basePrice + serviceFee + tva;

  return {
    days,
    discountPct,
    effectivePricePerDay,
    basePrice,
    serviceFee,
    tva,
    totalPrice,
  };
}
