export const normalizeText = (text) => {
  if (!text) return '';
  return text
    .replace(/\u00a0/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

export const extractWinningNumbers = ($cell) => {
  const text = $cell.text();
  const matches = text.match(/\d+/g);
  return matches ? matches.map(Number) : [];
};

export const parseDateToISO = (dateStr) => {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) {
    console.warn(`[Scraper] Could not parse date: ${dateStr}`);
    return dateStr; // Fallback to original
  }
  return date.toISOString().split('T')[0];
};
