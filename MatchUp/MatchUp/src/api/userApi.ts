const API_URL = 'http://192.168.1.106:5000/api'; 
import AsyncStorage from '@react-native-async-storage/async-storage';

export const registerUser = async (userData: any) => {
    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData),
        });

        const json = await response.json();

        if (!response.ok) {
            // Sunucudan hata dönerse (örn: 400, 500) hatayı fırlat
            throw new Error(json.error || 'Kayıt işlemi başarısız.');
        }

        return json; // Başarılı sonucu döndür
    } catch (error: any) {
        throw error;
    }
};
export const loginUser = async (credentials: any) => {
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(credentials),
        });

        const json = await response.json();

        if (!response.ok) {
            throw new Error(json.error || 'Giriş işlemi başarısız.');
        }

        return json; // { token, user, status } döner
    } catch (error: any) {
        throw error;
    }
};
export const updateUser = async (userData: { fullName: string; email: string }) => {
    try {
        const token = await AsyncStorage.getItem('userToken');

        const response = await fetch(`${API_URL}/auth/update`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(userData),
        });

        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json; // { message, user, status }
    } catch (error) {
        throw error;
    }
};

// AVATAR UPLOAD (Base64)
export const uploadAvatar = async (avatarBase64: string) => {
    try {
        const token = await AsyncStorage.getItem('userToken');

        const response = await fetch(`${API_URL}/auth/avatar`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ avatarBase64 }),
        });

        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json; // { message, user, status }
    } catch (error) {
        throw error;
    }
};