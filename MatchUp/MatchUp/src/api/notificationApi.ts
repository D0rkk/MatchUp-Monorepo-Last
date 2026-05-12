import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://192.168.1.106:5000/api'; 

export const getNotifications = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/notifications`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const markNotificationAsRead = async (notificationId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/notifications/${notificationId}/read`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};