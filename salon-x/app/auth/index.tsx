import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';

export default function AuthIndex() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/auth/login');
  }, [router]);

  return null;
}

