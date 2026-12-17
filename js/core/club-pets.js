// club-pets.js: the club's pets (club room phase 3, 17 Dec). A pet comes with its house, bought by the club from the
// bank as it grows (a cat from level 1, a dog from 4, a tiger from 7, a lion at 10). Set the house down and the pet
// lives round it (base-gl.js pet, diorama-view.js syncPets); the leaders name it (its name is kept on the house in
// the room: club_room_put). Pure.

/** Bottom to top: { house (its item id), kind (models/pets/pet-<kind>.glb), level, cost, size, walks }. */
export const PETS = [
  { house: 'club-pet-house-1', kind: 'cat', level: 1, cost: 600, size: 0.45, walks: true },
  { house: 'club-pet-house-2', kind: 'dog', level: 4, cost: 2500, size: 0.6, walks: true },
  { house: 'club-pet-house-3', kind: 'tiger', level: 7, cost: 6000, size: 1.0, walks: false },   // its walk clip rears up: it lies by its house
  { house: 'club-pet-house-4', kind: 'lion', level: 10, cost: 12000, size: 1.1, walks: true },
];
const BY_HOUSE = new Map(PETS.map((p) => [p.house, p]));
/** The pet that lives in this house, or null. */
export const petOfHouse = (id) => BY_HOUSE.get(id) || null;
/** The longest name a pet can have. */
export const PET_NAME_MAX = 16;
/** A name as kept: one line, no markup, at most PET_NAME_MAX letters ('' for none). */
export const cleanPetName = (s) => [...String(s ?? '').replace(/[<>\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim()].slice(0, PET_NAME_MAX).join('').trim();
