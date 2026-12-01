import type { CountryConfig } from '../types/assessment';

export const COUNTRIES: CountryConfig[] = [
  {
    code: 'IN',
    name: 'India',
    primaryEmergency: {
      number: '112',
      label: 'Emergency Response Support System (ERSS)',
      description: 'Official Government of India single emergency number for medical, police, and fire emergencies (112.gov.in).',
    },
    secondaryContacts: [
      {
        number: '102',
        label: 'National Ambulance Service',
        description: 'Official National Health Mission ambulance service across India.',
      },
      {
        number: '14416',
        label: 'Tele-MANAS Mental Health Helpline',
        description: '24/7 Government of India national mental health support line.',
      },
    ],
  },
  {
    code: 'US',
    name: 'United States',
    primaryEmergency: {
      number: '911',
      label: 'Emergency Medical Services',
      description: 'Immediate emergency medical, fire, and police dispatch.',
    },
    secondaryContacts: [
      {
        number: '988',
        label: 'Suicide & Crisis Lifeline',
        description: '24/7 free and confidential crisis support.',
      },
    ],
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    primaryEmergency: {
      number: '999',
      label: 'Emergency Services',
      description: 'Immediate life-threatening medical emergencies.',
    },
    secondaryContacts: [
      {
        number: '111',
        label: 'NHS 111',
        description: 'Urgent medical advice when it is not a life-threatening emergency.',
      },
    ],
  },
  {
    code: 'EU',
    name: 'European Union',
    primaryEmergency: {
      number: '112',
      label: 'European Emergency Number',
      description: 'Toll-free emergency services across all EU member states.',
    },
    secondaryContacts: [],
  },
  {
    code: 'CA',
    name: 'Canada',
    primaryEmergency: {
      number: '911',
      label: 'Emergency Services',
      description: 'Immediate emergency medical response.',
    },
    secondaryContacts: [
      {
        number: '988',
        label: 'Suicide Crisis Helpline',
        description: '24/7 crisis support across Canada.',
      },
    ],
  },
  {
    code: 'AU',
    name: 'Australia',
    primaryEmergency: {
      number: '000',
      label: 'Triple Zero Emergency',
      description: 'Immediate ambulance, fire, and police response.',
    },
    secondaryContacts: [
      {
        number: '1800 022 222',
        label: 'Healthdirect',
        description: '24/7 registered nurse health advice.',
      },
    ],
  },
  {
    code: 'SG',
    name: 'Singapore',
    primaryEmergency: {
      number: '995',
      label: 'SCDF Emergency Ambulance',
      description: 'Immediate life-threatening medical emergency response.',
    },
    secondaryContacts: [],
  },
  {
    code: 'OTHER',
    name: 'Other / International',
    primaryEmergency: {
      number: 'Local Emergency Number',
      label: 'Local Emergency Medical Services',
      description: 'Contact your country’s emergency ambulance number or go to the nearest emergency department.',
    },
    secondaryContacts: [],
  },
];

export const DEFAULT_COUNTRY_CODE = 'IN';

export function getCountryConfig(code: string): CountryConfig {
  return COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[COUNTRIES.length - 1]!;
}
