import { Trip, UtilityBill } from './types';

const DEFAULT_ML_URL = 'http://localhost:8000';
const ML_API_URL = (import.meta.env.VITE_ML_API_URL || DEFAULT_ML_URL).replace(/\/$/, '');

const buildUrl = (path: string) => `${ML_API_URL}${path}`;

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(buildUrl(path), {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {})
    },
    ...options
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`ML API ${response.status}: ${text || response.statusText}`);
  }

  return response.json() as Promise<T>;
}

export interface MLTrainResult {
  status: 'trained';
  metrics: {
    user_id: string;
    mae: number;
    baseline_mae: number;
    train_days: number;
    test_days: number;
    feature_cols: string[];
  };
}

export interface MLPredictResult {
  user_id: string;
  forecast_7_day: number;
  daily_forecast: { day: string; value: number }[];
  metrics?: {
    mae?: number;
    baseline_mae?: number;
  };
}

export interface MLClusterResult {
  status: 'ok';
  clusters: {
    user_id: string;
    cluster_id: number;
    cluster_label: string;
    features: Record<string, number>;
  }[];
  cluster_centroids: {
    cluster_id: number;
    avg_daily_travel: number;
    avg_daily_energy: number;
    trips_per_day: number;
    car_pct: number;
    bus_pct: number;
    bike_pct: number;
    train_pct: number;
    cluster_label: string;
  }[];
}

export const mlService = {
  async health() {
    return requestJson<{ status: string }>(`/api/health`);
  },

  async addTrip(userId: string, trip: Trip) {
    const vehicleLabel = trip.vehicle === 'Custom' ? trip.customVehicleName || 'Custom' : trip.vehicle;
    return requestJson<{ status: string }>(`/api/trips`, {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        date: trip.date,
        distance: trip.distance,
        co2: trip.co2,
        vehicle: vehicleLabel
      })
    });
  },

  async addBill(userId: string, bill: UtilityBill) {
    return requestJson<{ status: string }>(`/api/bills`, {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        date: bill.date,
        units: bill.units
      })
    });
  },

  async train(userId: string) {
    return requestJson<MLTrainResult>(`/api/train`, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId })
    });
  },

  async predict(userId: string) {
    return requestJson<MLPredictResult>(`/api/predict`, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId })
    });
  },

  async cluster() {
    return requestJson<MLClusterResult>(`/api/cluster`);
  }
};
