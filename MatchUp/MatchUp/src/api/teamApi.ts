import AsyncStorage from '@react-native-async-storage/async-storage';

// Bilgisayarınızın IP adresini buraya yazın (userApi.ts ile aynı olmalı)
const API_URL = 'http://192.168.1.106:5000/api'; 

// Tüm takımları getir
export const getTeams = async (searchTerm: string = '') => {
    try {
        // Eğer arama terimi varsa URL'ye ekle (?search=Galatasaray)
        const query = searchTerm ? `?search=${encodeURIComponent(searchTerm)}` : '';
        
        const response = await fetch(`${API_URL}/teams${query}`);
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
// Yeni takım kur
export const createTeam = async (teamData: { name: string; level: string }) => {
    try {
        // Token'ı al (Giriş yapmış kullanıcının yetkisi için)
        const token = await AsyncStorage.getItem('userToken');
        
        const response = await fetch(`${API_URL}/teams`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` // Token'ı gönderiyoruz
            },
            body: JSON.stringify(teamData),
        });

        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
export const getTeamDetails = async (teamId: number) => {
    try {
        const response = await fetch(`${API_URL}/teams/${teamId}`);
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json; // { team: {...}, history: [...] } döner
    } catch (error) {
        throw error;
    }
};
export const joinTeamRequest = async (teamId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/teams/${teamId}/join-request`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

// Kendi Takımımın Kadrosunu (ve İstekleri) Getir
export const getMyTeamRoster = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/my-team/roster`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json.roster; // array döner
    } catch (error) {
        throw error;
    }
};

// İsteği Onayla veya Reddet
export const respondToJoinRequest = async (membershipId: number, action: 'approve' | 'reject') => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/teams/members/${membershipId}`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ action })
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

// ==========================================
// HALı SAHA YÖNETIMI API FONKSİYONLARI
// ==========================================

export const getFacilityByUser = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities/my-facility`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const createFacility = async (facilityData: { name: string; location: string; address: string; latitude: number; longitude: number; capacity?: number; pricePerHour?: number; description?: string }) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(facilityData)
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const updateFacility = async (facilityId: number, facilityData: Partial<{ name: string; location: string; address: string; latitude: number; longitude: number; capacity: number; pricePerHour: number; description: string }>) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities/${facilityId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(facilityData)
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const deleteFacility = async (facilityId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/facilities/${facilityId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

// ==========================================
// HAZıRLIKLI ZAMAN SLOTLARI
// ==========================================

export const getAvailabilitySlots = async (facilityId: number) => {
    try {
        const response = await fetch(`${API_URL}/availability-slots/facility/${facilityId}`);
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const createAvailabilitySlot = async (slotData: { facilityId: number; dayOfWeek: number; startTime: string; endTime: string }) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/availability-slots`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(slotData)
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const updateAvailabilitySlot = async (slotId: number, slotData: Partial<{ dayOfWeek: number; startTime: string; endTime: string }>) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/availability-slots/${slotId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(slotData)
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

export const deleteAvailabilitySlot = async (slotId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/availability-slots/${slotId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

// Takımın geçmiş mesajlarını getir
export const getTeamMessages = async (teamId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/teams/${teamId}/messages`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
// Serbest Oyuncuları Getir
export const getFreeAgents = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/free-agents`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

// Oyuncuya Davet Gönder
export const invitePlayer = async (targetUserId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/invite-player`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ targetUserId })
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
export const updateTeamLineup = async (teamId: number, formation: string, lineup: any) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/teams/${teamId}/lineup`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ formation, lineup })
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
// Taktik tahtası için özel oyuncu ve takım verisi getirir
export const getTeamLineupData = async (teamId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        
        // YENİ ROTA URL'Sİ: /api/lineup/5
        const response = await fetch(`${API_URL}/lineup/${teamId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        // Hata ayıklamayı güçlendirdik (HTML dönerse patlamaması için)
        const text = await response.text(); 
        try {
            const json = JSON.parse(text);
            if (!response.ok) throw new Error(json.error);
            return json;
        } catch (e) {
            console.error("JSON Parse Hatası. Sunucudan dönen yanıt:", text);
            throw new Error("Sunucudan geçersiz bir veri döndü.");
        }
    } catch (error) {
        throw error;
    }
};
export const rateTeam = async (teamId: number, fairPlayRating: number, qualityRating: number, matchId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/teams/${teamId}/rate`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ fairPlayRating, qualityRating, matchId })
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
export const getLeaderboard = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/leaderboard`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json; // { quality: [...], fairPlay: [...] } döner
    } catch (error) {
        throw error;
    }
};
export const getFeedEvents = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/feed`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
// Kullanıcının Mevcut Takımını ve Onaylı Üyelerini Getir
export const getMyTeamAndRequests = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');

        // YENİ VE ÇAKIŞMAYAN ADRES!
        const response = await fetch(`${API_URL}/user-team`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.status === 404) {
            return { team: null, members: [] };
        }

        const json = await response.json();
        if (!response.ok) throw new Error(json.error || 'Takım bilgisi alınamadı.');

        return json;
    } catch (error: any) {
        console.error("getMyTeamAndRequests Hatası:", error.message);
        return { team: null, members: [] }; 
    }
};

// ==========================================
// İSTEK VE DAVET FONKSİYONLARI
// ==========================================

// 1. Takıma Katılma İsteği Gönder (Oyuncu)
export const applyToTeam = async (teamId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/teams/${teamId}/apply`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

// 2. Takıma Gelen İstekleri Çek (Kaptan)
export const getTeamRequests = async (teamId: number) => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/teams/${teamId}/requests`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};

// 3. İsteğe Yanıt Ver (Kaptan Onaylar/Reddeder)
export const respondToTeamRequest = async (teamId: number, applicantId: number, action: 'approve' | 'reject') => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/teams/${teamId}/respond`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ applicantId, action })
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};
// ==========================================
// BİLDİRİM VE DAVET FONKSİYONLARI
// ==========================================

export const getNotifications = async () => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/notifications`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json; // Array döner
    } catch (error) {
        throw error;
    }
};

export const respondToNotification = async (teamId: number, targetUserId: number, type: string, action: 'approve' | 'reject') => {
    try {
        const token = await AsyncStorage.getItem('userToken');
        const response = await fetch(`${API_URL}/notifications/respond`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ teamId, targetUserId, type, action })
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        return json;
    } catch (error) {
        throw error;
    }
};