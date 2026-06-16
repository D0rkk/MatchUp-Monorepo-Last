import AsyncStorage from '@react-native-async-storage/async-storage';

// IP adresinizi buraya yazın (userApi.ts ile aynı olmalı)
const API_URL = 'http://192.168.1.106:5000/api'; 

export const getMatches = async () => {
    try {
        const response = await fetch(`${API_URL}/matches`);
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

// Maç Oluştur (Koordinat Eklendi)
export const createMatch = async (matchData: { homeTeamId: number, date: string, location: string, latitude?: number, longitude?: number }) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/matches`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(matchData)
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
export const deleteMatch = async (matchId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        
        const response = await fetch(`${API_URL}/matches/${matchId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
export const joinMatch = async (matchId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        
        const response = await fetch(`${API_URL}/matches/${matchId}/join`, {
            method: 'PUT', // Güncelleme işlemi olduğu için PUT
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
export const updateMatchScore = async (matchId: number, scoreHome: number, scoreAway: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        
        const response = await fetch(`${API_URL}/matches/${matchId}/score`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ scoreHome, scoreAway }),
        });

        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
// Maçın geçmiş mesajlarını getir
export const getMatchMessages = async (matchId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/matches/${matchId}/messages`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
export const selectMotm = async (matchId: number, motmUserId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/matches/${matchId}/motm`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ motmUserId })
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

// Maç için kalan aksiyonları kontrol et (kaptan: değerlendirme ve MOTM)
export const getMatchActions = async (matchId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/matches/${matchId}/actions`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

// Bildirimi okundu olarak işaretle
export const dismissNotification = async (notifId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/notifications/${notifId}/read`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        return json;
    } catch (error) {
        throw error;
    }
};

// ==========================================
// TURNUVA API FONKSİYONLARI
// ==========================================

export const getTournaments = async (facilityId: number) => {
    try {
        const response = await fetch(`${API_URL}/tournaments/facility/${facilityId}`);
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const getTournamentDetails = async (tournamentId: number) => {
    try {
        const response = await fetch(`${API_URL}/tournaments/${tournamentId}`);
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const createTournament = async (tournamentData: { facilityId: number; name: string; description?: string; tournamentDate: string; startTime: string; maxTeams: number; entryFee?: number; prizePool?: number; bracketType?: string }) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/tournaments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(tournamentData)
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const registerTeamForTournament = async (tournamentId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/tournaments/${tournamentId}/register-team`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const generateTournamentBracket = async (tournamentId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/tournaments/${tournamentId}/generate-bracket`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const getTournamentMatches = async (tournamentId: number) => {
    try {
        const response = await fetch(`${API_URL}/tournaments/${tournamentId}/matches`);
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const recordTournamentMatchScore = async (tournamentId: number, matchId: number, scoreHome: number, scoreAway: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/tournaments/${tournamentId}/match/${matchId}/score`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ scoreHome, scoreAway })
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const getAllTournaments = async () => {
    try {
        const response = await fetch(`${API_URL}/feed/tournaments`);
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};