export type PinType = 'past' | 'upcoming' | 'dream';

export interface Pin {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: PinType;
  description: string;
  user_id: string;
  tags: string[];
  created_at: string;
}

export interface User {
  id: string;
  name: string;
}
