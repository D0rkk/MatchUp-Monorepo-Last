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

        // Önce response'un text halini alalım
        const responseText = await response.text();

        // JSON parse etmeyi deneyelim
        let json;
        try {
            json = JSON.parse(responseText);
        } catch (parseError) {
            // Sunucu JSON yerine HTML döndüyse (ör: 413 Payload Too Large)
            console.error('Sunucu JSON dışı yanıt döndü:', responseText.substring(0, 200));
            throw new Error('Sunucu hatası: Fotoğraf boyutu çok büyük olabilir. Daha küçük bir fotoğraf deneyin.');
        }

        if (!response.ok) throw new Error(json.error || 'Fotoğraf yüklenemedi.');
        return json; // { message, user, status }
    } catch (error) {
        throw error;
    }
};

export const reportUser = async (userId: number, reason: string) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/users/${userId}/report`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ reason })
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Şikayet edilemedi.');
        return json;
    } catch (error) {
        throw error;
    }
};

export const blockUser = async (userId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/users/${userId}/block`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Kullanıcı engellenemedi.');
        return json;
    } catch (error) {
        throw error;
    }
};