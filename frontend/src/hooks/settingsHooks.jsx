import { useState, useCallback } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export function usePrimaryColorSetting() {
  const [setting, setSetting] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const getPrimaryColorSetting = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/settings/color`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to fetch primary color setting');
      }

      setSetting(data);
      return { success: true, data };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updatePrimaryColorSetting = useCallback(async (value, description) => {
    setIsLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const payload = { value };
      if (description !== undefined) {
        payload.description = description;
      }

      const response = await fetch(`${API_BASE_URL}/settings/color`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to update primary color setting');
      }

      setSetting(data);
      return { success: true, data };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    setting,
    getPrimaryColorSetting,
    updatePrimaryColorSetting,
    isLoading,
    error,
  };
}