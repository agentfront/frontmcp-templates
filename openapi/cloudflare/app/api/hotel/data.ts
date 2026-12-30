/** Made-up rooms and bookings. Nothing is ever stored, so no call can change them. */
export const rooms = [
  { id: 'studio', name: 'Studio', price: 70, sleeps: 1, has: ['desk', 'shower'], freeOn: ['Monday', 'Tuesday', 'Wednesday', 'Sunday'] },
  { id: 'attic', name: 'Attic', price: 90, sleeps: 2, has: ['skylight', 'bath'], freeOn: ['Tuesday', 'Thursday', 'Friday', 'Sunday'] },
  { id: 'library', name: 'Library', price: 110, sleeps: 2, has: ['fireplace', '400 books'], freeOn: ['Monday', 'Wednesday', 'Thursday'] },
  { id: 'garden', name: 'Garden', price: 120, sleeps: 3, has: ['terrace', 'bath'], freeOn: ['Monday', 'Wednesday', 'Friday', 'Sunday'] },
  { id: 'harbor', name: 'Harbor', price: 140, sleeps: 4, has: ['balcony', 'sea view'], freeOn: ['Tuesday', 'Wednesday', 'Sunday'] },
  { id: 'tower', name: 'Tower', price: 190, sleeps: 6, has: ['two floors', 'telescope'], freeOn: ['Monday', 'Thursday', 'Friday'] },
];

export const bookings = [
  { id: 'B-204', guest: 'Maya', room: 'Harbor', night: 'Friday' },
  { id: 'B-205', guest: 'Tomas', room: 'Studio', night: 'Saturday' },
];

export const guests = [
  { name: 'Maya', email: 'maya@example.com' },
  { name: 'Tomas', email: 'tomas@example.com' },
];
