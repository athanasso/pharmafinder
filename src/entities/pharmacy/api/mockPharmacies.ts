/**
 * Development / offline mock pharmacies around Athens.
 * Used only when the live API is unreachable and no AsyncStorage cache exists.
 */

import type { Pharmacy } from '@/entities/pharmacy';

export const MOCK_PHARMACIES: Pharmacy[] = [
  {
    id: 'mock-1',
    handle: 'mock-1',
    name: 'Φαρμακείο Παπαδόπουλος',
    address: 'Σταδίου 24',
    city: 'Αθήνα',
    municipality: 'Αθήνα',
    postalCode: '10564',
    phone: '+302103211111',
    latitude: 37.9795,
    longitude: 23.7305,
    operatingHours: '08:00 – 14:00 · 17:30 – 21:00',
    status: 'open',
  },
  {
    id: 'mock-2',
    handle: 'mock-2',
    name: 'Φαρμακείο Κωνσταντίνου',
    address: 'Πανεπιστημίου 48',
    city: 'Αθήνα',
    municipality: 'Αθήνα',
    postalCode: '10679',
    phone: '+302103222222',
    latitude: 37.9832,
    longitude: 23.7328,
    operatingHours: 'Εφημερεύον · 24ωρο',
    status: 'open',
  },
  {
    id: 'mock-3',
    handle: 'mock-3',
    name: 'Φαρμακείο Νίκης',
    address: 'Ερμού 12',
    city: 'Αθήνα',
    municipality: 'Αθήνα',
    postalCode: '10563',
    phone: '+302103233333',
    latitude: 37.9768,
    longitude: 23.7261,
    operatingHours: 'Αύριο 08:00 – 23:00',
    status: 'scheduled',
  },
  {
    id: 'mock-4',
    handle: 'mock-4',
    name: 'Φαρμακείο Ακρόπολης',
    address: 'Διονυσίου Αρεοπαγίτου 15',
    city: 'Αθήνα',
    municipality: 'Αθήνα',
    postalCode: '11742',
    phone: '+302103244444',
    latitude: 37.9695,
    longitude: 23.7282,
    operatingHours: 'Κλειστό',
    status: 'closed',
  },
];
