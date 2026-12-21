/**
 * Domain model aligned with PharmaFinder's public web API
 * (https://www.pharmafinder.app — see eliac7/pharmafinder-greece).
 */

/** Matches the web app's time filter buttons: Τώρα / Σήμερα / Αύριο. */
export type PharmacyDutyMode = 'now' | 'today' | 'tomorrow';

export type PharmacyStatus =
  | 'open'
  | 'closing_soon'
  | 'closed'
  | 'scheduled';

/**
 * Canonical pharmacy entity used by Map / List UI.
 */
export type Pharmacy = {
  id: string;
  handle: string;
  name: string;
  address: string;
  city: string;
  municipality: string;
  postalCode: string;
  phone: string | null;
  latitude: number;
  longitude: number;
  /** Human-readable operating hours. */
  operatingHours: string;
  status: PharmacyStatus;
  isFrequentDuty?: boolean;
  closesAt?: string | null;
  duties?: {
    today?: Partial<ApiDutySummary>;
    tomorrow?: Partial<ApiDutySummary>;
  };
};

export type PharmacyWithDistance = Pharmacy & {
  distanceKm: number;
};

export type NearbyPharmaciesParams = {
  lat: number;
  lng: number;
  radiusKm: number;
  mode?: PharmacyDutyMode;
  query?: string;
};

/** Raw item shape returned by POST /v1/pharmacies/nearby after decrypt. */
export type ApiDutySummary = {
  data_status: 'fresh' | 'partial' | 'stale' | 'unknown';
  observed_at: string | null;
  is_on_duty: boolean | null;
  closes_at: string | null;
  periods: Array<{
    opens_at: string;
    closes_at: string;
    date?: string | null;
  }>;
};

export type ApiNearbyItem = {
  handle: string;
  name: string;
  address_short: string;
  city: string;
  public_id: string | null;
  phone: string | null;
  distance_km: number | null;
  latitude: number | null;
  longitude: number | null;
  is_frequent_duty: boolean;
  duty_summary: ApiDutySummary;
};

export type ApiNearbyResponse = {
  items: ApiNearbyItem[];
  returned_count: number;
  has_more: boolean;
  duty_coverage?: {
    status: string;
    complete: boolean;
    observed_at: string | null;
  };
};
