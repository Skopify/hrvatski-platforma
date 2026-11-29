/**
 * Nummers die je zelf toevoegt, met je eigen vertaling.
 *
 * `lyrics` is de songtekst zoals je hem plakte, opgeschoond tot één regel per
 * regel. `vertaling` is een JSON-lijst die daar regel voor regel naast ligt.
 * Net als `schrijfwerk` is dit werk en geen kennis: het telt niet mee voor XP of
 * herhalingen en gaat niet weg bij «voortgang wissen».
 */
export const sql = `
CREATE TABLE liedje (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titel TEXT NOT NULL,
  artiest TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',
  lyrics TEXT NOT NULL,
  vertaling TEXT NOT NULL DEFAULT '[]',
  gemaakt INTEGER NOT NULL,
  bijgewerkt INTEGER NOT NULL
);
`;
