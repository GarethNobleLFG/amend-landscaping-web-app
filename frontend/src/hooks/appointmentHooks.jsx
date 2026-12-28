import { useState } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export function useCreateAppointment() {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const createAppointment = async (appointmentData) => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await fetch(`${API_BASE_URL}/appointments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(appointmentData),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || 'Failed to create appointment');
            }

            const newAppointment = await response.json();
            return { success: true, data: newAppointment };
        }
        catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        }
        finally {
            setIsLoading(false);
        }
    };

    return { createAppointment, isLoading, error };
}
