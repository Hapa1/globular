import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Pin } from '../types';

export function usePins(userId: string | undefined) {
  const [pins, setPins] = useState<Pin[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchPins = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    const { data } = await supabase
      .from('locations')
      .select('*')
      .order('created_at', { ascending: false });
    setPins((data as Pin[]) ?? []);
    setIsLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchPins();
  }, [fetchPins]);

  const addPin = async (pin: Omit<Pin, 'id' | 'created_at'>) => {
    const { data, error } = await supabase
      .from('locations')
      .insert(pin)
      .select()
      .single();
    if (!error && data) {
      setPins((prev) => [data as Pin, ...prev]);
    }
    return { data, error };
  };

  const deletePin = async (id: string) => {
    const { error } = await supabase
      .from('locations')
      .delete()
      .eq('id', id);
    if (!error) {
      setPins((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const updatePin = async (id: string, updates: Partial<Omit<Pin, 'id' | 'created_at' | 'user_id'>>) => {
    const { data, error } = await supabase
      .from('locations')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (!error && data) {
      setPins((prev) => prev.map((p) => (p.id === id ? (data as Pin) : p)));
    }
    return { data, error };
  };

  const upvotePin = async (id: string) => {
    // Get current pin to increment upvotes
    const currentPin = pins.find(p => p.id === id);
    const currentUpvotes = currentPin?.upvotes ?? 0;
    
    const { data, error } = await supabase
      .from('locations')
      .update({ upvotes: currentUpvotes + 1 })
      .eq('id', id)
      .select()
      .single();
    
    if (!error && data) {
      setPins((prev) => prev.map((p) => (p.id === id ? (data as Pin) : p)));
    }
    return { data, error };
  };

  return { pins, isLoading, addPin, deletePin, updatePin, upvotePin, refetch: fetchPins };
}
