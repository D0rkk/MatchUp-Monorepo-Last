import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// IP Adresinizi buraya yazın (userApi.ts ile aynı olmalı!)
const API_URL = 'http://192.168.1.106:5000/api'; 

interface AuthContextType {
    user: any | null;
    token: string | null;
    isFacilityOwner: boolean;
    isLoading: boolean;
    login: (token: string, userData: any) => Promise<void>;
    logout: () => Promise<void>;
    updateUser: (partialData: any) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    token: null,
    isFacilityOwner: false,
    isLoading: true,
    login: async () => {},
    logout: async () => {},
    updateUser: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<any | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isFacilityOwner, setIsFacilityOwner] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Uygulama açılışında çalışır
    useEffect(() => {
        const loadStoredData = async () => {
            console.log('🔵 [AuthContext] loadStoredData başladı...');
            try {
                const storedToken = await AsyncStorage.getItem('userToken');
                const storedUser = await AsyncStorage.getItem('userData');
                console.log('🔵 [AuthContext] Stored token var mı?', !!storedToken);

                if (storedToken) {
                    // Token var ama geçerli mi? Backend'e soralım.
                    try {
                        const response = await fetch(`${API_URL}/auth/me`, {
                            method: 'GET',
                            headers: {
                                'Authorization': `Bearer ${storedToken}`
                            }
                        });

                        if (response.ok) {
                            // Backend "Tamam" dedi, kullanıcı duruyor.
                            const data = await response.json();
                            setToken(storedToken);
                            setUser(data.user); // En güncel kullanıcı bilgisini al
                            setIsFacilityOwner(data.user?.isFacilityOwner || false);
                        } else {
                            // Backend "Hata" dedi (Kullanıcı silinmiş veya token süresi bitmiş)
                            console.log("Token geçersiz veya kullanıcı silinmiş. Oturum kapatılıyor.");
                            await AsyncStorage.removeItem('userToken');
                            await AsyncStorage.removeItem('userData');
                            setToken(null);
                            setUser(null);
                            setIsFacilityOwner(false);
                        }
                    } catch (networkError) {
                        console.error("Sunucuya ulaşılamadı, yerel veri kullanılıyor:", networkError);
                        // Sunucu kapalıysa ama token varsa, geçici olarak içeri alabiliriz 
                        // veya güvenli olsun diye atabiliriz. Şimdilik içeri alıyoruz:
                        if (storedUser) {
                            const parsedUser = JSON.parse(storedUser);
                            setToken(storedToken);
                            setUser(parsedUser);
                            setIsFacilityOwner(parsedUser?.isFacilityOwner || false);
                        }
                    }
                } else {
                    console.log('🔵 [AuthContext] Hiç token yok, yeni kullanıcı');
                    setIsFacilityOwner(false);
                }
            } catch (e) {
                console.error("❌ [AuthContext] Veri yükleme hatası:", e);
            } finally {
                console.log('🟢 [AuthContext] Loading tamamlandı, isLoading: false');
                setIsLoading(false);
            }
        };

        loadStoredData();
    }, []);

    const login = async (newToken: string, userData: any) => {
        setToken(newToken);
        setUser(userData);
        setIsFacilityOwner(userData?.isFacilityOwner || false);
        await AsyncStorage.setItem('userToken', newToken);
        await AsyncStorage.setItem('userData', JSON.stringify(userData));
    };

    const updateUser = async (partialData: any) => {
        const updatedUser = { ...user, ...partialData };
        setUser(updatedUser);
        setIsFacilityOwner(updatedUser?.isFacilityOwner || false);
        await AsyncStorage.setItem('userData', JSON.stringify(updatedUser));
    };

    const logout = async () => {
        try {
            console.log("🔴 Logout işlemi başladı...");
            setToken(null);
            setUser(null);
            setIsFacilityOwner(false);
            await AsyncStorage.removeItem('userToken');
            await AsyncStorage.removeItem('userData');
            console.log("🔴 Token ve user temizlendi, navigation guard otomatik yönlendirecek");
        } catch (error) {
            console.error("❌ Logout hatası:", error);
        }
    };

    return (
        <AuthContext.Provider value={{ user, token, isFacilityOwner, isLoading, login, logout, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);