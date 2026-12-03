'use client';

import { useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

export default function TestSupabase() {
  useEffect(() => {
    async function testConnection() {
      const { data, error } = await supabase
        .from('products')
        .select('*');

      if (error) {
        console.error('Connection failed:', error.message);
      } else {
        console.log('Supabase connected successfully!');
        console.log(data);
      }
    }

    testConnection();
  }, []);

  return (
    <div>
      <h1>Testing Supabase Connection</h1>
      <p>Check your browser console for the result.</p>
    </div>
  );
}