import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://192.168.1.106:5000/api';

export const createTournament = async (data: any) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/tournaments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Turnuva oluşturulamadı.');
        return json;
    } catch (error) {
        throw error;
    }
};

export const getMyFacilityTournaments = async (facilityId: number | string) => {
    try {
        const response = await fetch(`${API_URL}/tournaments/facility/${facilityId}`, {
            method: 'GET'
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Turnuvalar getirilemedi.');
        return json;
    } catch (error) {
        throw error;
    }
};

export const generateBracket = async (tournamentId: number | string) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/tournaments/${tournamentId}/generate-bracket`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Fikstür oluşturulamadı.');
        return json;
    } catch (error) {
        throw error;
    }
};
