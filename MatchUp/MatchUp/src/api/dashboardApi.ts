import AsyncStorage from '@react-native-async-storage/async-storage';

// DİKKAT: Buraya kendi bilgisayarının güncel IPv4 adresini yaz!
const API_URL = 'http://192.168.1.106:5000/api'; 

export const getDashboardData = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        
        console.log("Dashboard verisi çekiliyor..."); // Hata ayıklama için
        
        const response = await fetch(`${API_URL}/dashboard`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        const json = await response.json();
        
        if (!response.ok) {
            throw new Error(json.error || 'Veri alınamadı');
        }
        
        return json;
    } catch (error) {
        console.error("Dashboard API Hatası:", error);
        throw error; // Hatayı UI'a fırlat
    }
};
