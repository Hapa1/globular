export type PinType = 'past' | 'upcoming' | 'dream' | 'idea' | 'custom';

export interface Pin {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: PinType;
  emoji?: string;
  description: string;
  user_id: string;
  tags: string[];
  image_url?: string;
  // Date fields - format: "YYYY-MM" or "YYYY-MM-DD"
  upcoming_date?: string; // For 'upcoming' type
  visited_start?: string; // For 'past' type
  visited_end?: string;   // For 'past' type
  upvotes?: number;       // Total upvote count
  created_at: string;
}

// Track user upvotes per pin (stored in localStorage)
export interface UserUpvotes {
  [pinId: string]: number; // How many times this user upvoted this pin (max 50)
}

export interface User {
  id: string;
  name: string;
}
