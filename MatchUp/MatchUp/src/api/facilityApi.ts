import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://192.168.1.106:5000/api';

export const getMyCalendar = async (startDate: string, endDate: string) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities/my-calendar?startDate=${startDate}&endDate=${endDate}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Takvim getirilemedi.');
        return json;
    } catch (error) {
        throw error;
    }
};

export const getMyFacility = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities/my-facility`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Tesis getirilemedi.');
        return json;
    } catch (error) {
        throw error;
    }
};

export const bookSlot = async (bookedDate: string, startTime: string, endTime: string, note?: string) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities/book-slot`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ bookedDate, startTime, endTime, note })
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Rezervasyon yapılamadı.');
        return json;
    } catch (error) {
        throw error;
    }
};

export const createFacility = async (data: any) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Tesis oluşturulamadı.');
        return json;
    } catch (error) {
        throw error;
    }
};

export const updateFacility = async (id: string | number, data: any) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Tesis güncellenemedi.');
        return json;
    } catch (error) {
        throw error;
    }
};

export const getAllFacilities = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Tesisler getirilemedi.');
        return json;
    } catch (error) {
        throw error;
    }
};

export const getFacilityById = async (id: string | number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities/${id}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Tesis detayı getirilemedi.');
        return json;
    } catch (error) {
        throw error;
    }
};

export const getFacilityCalendar = async (id: string | number, startDate: string, endDate: string) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities/${id}/calendar?startDate=${startDate}&endDate=${endDate}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Takvim getirilemedi.');
        return json;
    } catch (error) {
        throw error;
    }
};

export const bookSlotAsPlayer = async (id: string | number, bookedDate: string, startTime: string, endTime: string) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities/${id}/book-player`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ bookedDate, startTime, endTime })
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Rezervasyon yapılamadı.');
        return json;
    } catch (error) {
        throw error;
    }
};
