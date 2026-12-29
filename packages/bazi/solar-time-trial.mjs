// NOAA fractional-year approximation. Input and output dates use a UTC
// representation of wall-clock fields so the host time zone cannot affect them.
export function apparentSolarTime(date, hour, minute, second, longitude) {
  const { year, month, day } = date;
  const civil = Date.UTC(year, month - 1, day, hour, minute, second);
  const yearStart = Date.UTC(year, 0, 1);
  const daysInYear = (Date.UTC(year + 1, 0, 1) - yearStart) / 86_400_000;
  const gamma = 2 * Math.PI / daysInYear * ((civil - yearStart) / 86_400_000 - 0.5);
  const equationMinutes = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma)
    - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma)
    - 0.040849 * Math.sin(2 * gamma));
  const seconds = Math.round((equationMinutes + 4 * (longitude - 120)) * 60);
  return { corrected: new Date(civil + seconds * 1000), offsetSeconds: seconds };
}
