import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, Modal, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import Colors from '../../src/constants/Colors';
import { User, Shield, Settings, LogOut, ChevronRight, Edit3, X, Zap, Target, Award, Crown, Star, Lock, Camera, Bell, FileText, Sprout, UserPlus, Compass, Flame, Brain, Search, Swords, ShieldCheck, Heart, Scale, Handshake, Trophy, Medal, Home, Moon } from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Polygon, Line, Text as SvgText, TSpan } from 'react-native-svg';
import Slider from '@react-native-community/slider';
import { uploadAvatar } from '../../src/api/userApi';
import ConfettiCannon from 'react-native-confetti-cannon';
import { useTheme } from '../../src/context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';

// DİKKAT: Buraya kendi güncel IPv4 adresini yaz!
const API_URL = 'http://192.168.1.106:5000/api';

const POSITIONS = ['KL', 'SLB', 'STP', 'SGB', 'MOO', 'MDO', 'MO', 'SLO', 'SGO', 'SGK', 'SLK', 'SNT'];
const MAX_TOTAL_POINTS = 450;
const STAT_KEYS = ['pace', 'shooting', 'passing', 'dribbling', 'defending', 'physical'];

const STAT_CONFIG = [
    { label: 'Hız (Pace)', key: 'pace' },
    { label: 'Şut (Shooting)', key: 'shooting' },
    { label: 'Pas (Passing)', key: 'passing' },
    { label: 'Top Sürme (Dribbling)', key: 'dribbling' },
    { label: 'Defans (Defending)', key: 'defending' },
    { label: 'Fizik Gücü (Physical)', key: 'physical' },
];

const BADGE_DEFINITIONS = [
    // Kategori 1: Bireysel Performans ve Kariyer
    { key: 'rookie', title: 'Çaylak (Rookie)', desc: 'İlk maçını tamamladın.', icon: Sprout, color: '#10B981', category: 1 },
    { key: 'most_wanted', title: 'Aranan Kan', desc: 'En az 5 farklı takımdan davet aldın.', icon: UserPlus, color: '#3B82F6', category: 1 },
    { key: 'golden_flash', title: 'Altın Şimşek', desc: 'Toplam 5 kez Maçın Yıldızı (MOTM) seçildin.', icon: Zap, color: '#F59E0B', category: 1 },
    { key: 'loyal_legionnaire', title: 'Sadık Lejyoner', desc: 'Aynı takımın formasıyla aralıksız 20 maça çıktın.', icon: Shield, color: '#8B5CF6', category: 1 },
    { key: 'traveler', title: 'Gezgin', desc: 'En az 5 farklı halı sahada maç oynadın.', icon: Compass, color: '#EC4899', category: 1 },

    // Kategori 2: Kaptanlık ve Takım Başarıları
    { key: 'invincibles', title: 'Yenilmez Armada', desc: 'Takım olarak 5 maçta hiç yenilmediniz.', icon: Flame, color: '#EF4444', category: 2 },
    { key: 'mastermind', title: 'Taktik Dehası', desc: 'Kaptan olarak takımla 15 galibiyet elde ettin.', icon: Brain, color: '#6366F1', category: 2 },
    { key: 'scout_master', title: 'Kaşif', desc: 'Takımından bir oyuncu MOTM seçildi.', icon: Search, color: '#14B8A6', category: 2 },
    { key: 'giant_slayer', title: 'Dev Avcısı', desc: 'Sıralamada üstte olan bir takımı mağlup ettin.', icon: Swords, color: '#F43F5E', category: 2 },
    { key: 'the_wall', title: 'Duvar', desc: 'Takımınla 3 maç boyunca gol yemedin.', icon: ShieldCheck, color: '#64748B', category: 2 },

    // Kategori 3: Centilmenlik ve Topluluk
    { key: 'knight', title: 'Şövalye', desc: 'Takım fair-play ortalaman 4.5 üzerinde.', icon: Heart, color: '#F43F5E', category: 3 },
    { key: 'fair_judge', title: 'Adil Yargıç', desc: 'Değerlendirmeleri 10 maç eksiksiz yaptın.', icon: Scale, color: '#8B5CF6', category: 3 },
    { key: 'peacemaker', title: 'Arabulucu', desc: 'Uyuşmazlık yaşamadan 10 maçı tamamladın.', icon: Handshake, color: '#10B981', category: 3 },
    { key: 'vip_regular', title: 'VIP Müşteri', desc: 'Aynı tesiste 10 maç oynadın.', icon: Crown, color: '#F59E0B', category: 3 },

    // Kategori 4: Turnuva ve Tesis 
    { key: 'trophy_hunter', title: 'Kupa Avcısı', desc: 'Bir halı saha turnuvasında Şampiyon oldun.', icon: Trophy, color: '#F59E0B', category: 4 },
    { key: 'gladiator', title: 'Gladyatör', desc: 'Bir turnuvada en az 2 kez MOTM seçildin.', icon: Medal, color: '#8B5CF6', category: 4 },
    { key: 'the_host', title: 'Ev Sahibi', desc: 'Tesisinde 50 maç sorunsuz şekilde oynandı.', icon: Home, color: '#3B82F6', category: 4 },
    { key: 'festival_boss', title: 'Festival Organizatörü', desc: 'Tesisinde 8 takımlık turnuva tamamlandı.', icon: Star, color: '#EC4899', category: 4 },
];

const ProfileScreen: React.FC = () => {
    const router = useRouter();
    const { logout, user, updateUser } = useAuth();
    const { theme, setTheme, colors, isDark } = useTheme();

    const styles = createStyles(colors, isDark);
    const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");

    const [loading, setLoading] = useState(true);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [stats, setStats] = useState<any>(null);
    const [userBadges, setUserBadges] = useState<string[]>([]);
    const [myTeamId, setMyTeamId] = useState<number | null>(null);

    const [statsModalVisible, setStatsModalVisible] = useState(false);
    const [settingsModalVisible, setSettingsModalVisible] = useState(false);
    const [newBadgesEarned, setNewBadgesEarned] = useState<any[]>([]);
    const [selectedBadge, setSelectedBadge] = useState<any>(null);
    const [editStats, setEditStats] = useState<any>({
        pace: 50, shooting: 50, passing: 50, dribbling: 50, defending: 50, physical: 50, position: 'MO', alt_positions: []
    });
    const [savingStats, setSavingStats] = useState(false);

    const currentTotal = STAT_KEYS.reduce((sum, key) => sum + (editStats[key] || 50), 0);
    const remainingPoints = MAX_TOTAL_POINTS - currentTotal;

    const fetchData = async () => {
        try {
            const token = await AsyncStorage.getItem('userToken');

            const checkRes = await fetch(`${API_URL}/users/badges/check`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const checkData = await checkRes.json();
            if (checkData.success && checkData.newBadges && checkData.newBadges.length > 0) {
                const fullBadges = checkData.newBadges.map((b: string) => BADGE_DEFINITIONS.find(def => def.key === b)).filter(Boolean);
                setNewBadgesEarned(fullBadges);
            }
            if (checkData.success && checkData.allBadges) {
                setUserBadges(checkData.allBadges);
            } else {
                const badgeRes = await fetch(`${API_URL}/users/badges`, { headers: { 'Authorization': `Bearer ${token}` } });
                if (badgeRes.ok) setUserBadges(await badgeRes.json());
            }

            const response = await fetch(`${API_URL}/users/stats`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await response.json();
            if (response.ok) {
                let parsedAlts: string[] = [];
                if (Array.isArray(data.alt_positions)) {
                    parsedAlts = data.alt_positions;
                } else if (typeof data.alt_positions === 'string') {
                    parsedAlts = data.alt_positions.replace(/^{|}$/g, '').split(',').filter(Boolean);
                }

                const formattedData = { ...data, alt_positions: parsedAlts };
                setStats(formattedData);
                setEditStats(formattedData);
            }

            // Kullanıcının takım ID'sini çek (Lineup yönlendirmesi için)
            try {
                const teamRes = await fetch(`${API_URL}/user-team`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (teamRes.ok) {
                    const teamData = await teamRes.json();
                    if (teamData?.team?.id) {
                        setMyTeamId(teamData.team.id);
                    }
                }
            } catch (_) {
                // Takım yoksa sorun değil
            }

            // Avatar'ı güncelle
            if (user?.avatarUrl) {
                setAvatarUrl(user.avatarUrl);
            }
        } catch (error) {
            console.error("Veriler çekilemedi", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleLogout = () => {
        Alert.alert("Çıkış Yap", "Hesabınızdan çıkış yapmak istediğinize emin misiniz?", [
            { text: "İptal", style: "cancel" },
            { text: "Çıkış Yap", style: "destructive", onPress: async () => await logout() }
        ]);
    };

    const handleSaveStats = async () => {
        setSavingStats(true);
        try {
            const token = await AsyncStorage.getItem('userToken');
            const response = await fetch(`${API_URL}/users/stats`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(editStats)
            });

            if (response.ok) {
                Alert.alert("Başarılı", "Yetenekleriniz güncellendi! ⚡");
                setStats({ ...editStats, motm_count: stats.motm_count }); // motm_count'ı kaybetmemek için ekledik
                setStatsModalVisible(false);
                fetchData();
            } else {
                Alert.alert("Hata", "Güncellenemedi.");
            }
        } catch (error) {
            Alert.alert("Hata", "Bir sorun oluştu.");
        } finally {
            setSavingStats(false);
        }
    };

    const handleMainPositionChange = (pos: string) => {
        const currentAlts = editStats.alt_positions || [];
        setEditStats({
            ...editStats,
            position: pos,
            alt_positions: currentAlts.filter((p: string) => p !== pos)
        });
    };

    const toggleAltPosition = (pos: string) => {
        const currentAlts = editStats.alt_positions || [];
        if (editStats.position === pos) return Alert.alert("Hata", "Ana pozisyonunuzu alternatif olarak seçemezsiniz.");

        if (currentAlts.includes(pos)) {
            setEditStats({ ...editStats, alt_positions: currentAlts.filter((p: string) => p !== pos) });
        } else {
            if (currentAlts.length >= 3) return Alert.alert("Limit", "En fazla 3 adet alternatif pozisyon seçebilirsiniz.");
            setEditStats({ ...editStats, alt_positions: [...currentAlts, pos] });
        }
    };

    // FOTOĞRAF SEÇİCİ
    const pickImage = async () => {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
            Alert.alert("İzin Eksik", "Fotoğraf seçmek için galeri erişimi gereklidir.");
            return;
        }

        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
            base64: true,
        });

        if (!result.canceled && result.assets && result.assets.length > 0 && result.assets[0].base64) {
            uploadNewAvatar(result.assets[0].base64);
        }
    };

    const takePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert("İzin Eksik", "Kamera erişimi gereklidir.");
            return;
        }

        let result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
            base64: true,
        });

        if (!result.canceled && result.assets && result.assets.length > 0 && result.assets[0].base64) {
            uploadNewAvatar(result.assets[0].base64);
        }
    };

    const uploadNewAvatar = async (base64: string) => {
        setUploadingAvatar(true);
        try {
            const avatarBase64 = `data:image/jpeg;base64,${base64}`;
            const response = await uploadAvatar(avatarBase64);

            setAvatarUrl(avatarBase64);
            // AuthContext'i güncelle ki diğer ekranlar da yeni avatarı görsün
            await updateUser({ avatarUrl: avatarBase64 });
            Alert.alert("Başarılı", "Profil fotoğrafınız güncellendi! 📸");
        } catch (error: any) {
            Alert.alert("Hata", error.message || "Fotoğraf yüklenemedi.");
        } finally {
            setUploadingAvatar(false);
        }
    };

    const renderMenuItem = (icon: React.ReactNode, text: string, onPress?: () => void) => (
        <TouchableOpacity style={styles.menuItem} onPress={onPress}>
            {icon}
            <Text style={styles.menuItemText}>{text}</Text>
            <ChevronRight size={20} color={colors.secondary} />
        </TouchableOpacity>
    );

    const RadarChart = () => {
        if (!stats) return null;
        const size = 260; const center = size / 2; const radius = 80;
        const categories = [
            { label: 'HIZ', value: stats.pace },
            { label: 'ŞUT', value: stats.shooting },
            { label: 'PAS', value: stats.passing },
            { label: 'DRB', value: stats.dribbling },
            { label: 'DEF', value: stats.defending },
            { label: 'FİZ', value: stats.physical },
        ];
        const angleStep = (Math.PI * 2) / categories.length;

        const statPoints = categories.map((cat, i) => {
            const angle = i * angleStep - Math.PI / 2;
            const r = (cat.value / 99) * radius;
            return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}`;
        }).join(' ');

        const renderGrid = () => [0.2, 0.4, 0.6, 0.8, 1].map((level, index) => {
            const points = categories.map((_, i) => {
                const angle = i * angleStep - Math.PI / 2;
                const r = radius * level;
                return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}`;
            }).join(' ');
            return <Polygon key={index} points={points} stroke="#e0e0e0" strokeWidth="1" fill="none" />;
        });

        const renderAxes = () => categories.map((_, i) => {
            const angle = i * angleStep - Math.PI / 2;
            return <Line key={i} x1={center} y1={center} x2={center + radius * Math.cos(angle)} y2={center + Math.sin(angle) * radius} stroke="#e0e0e0" strokeWidth="1" />;
        });

        const renderLabels = () => categories.map((cat, i) => {
            const angle = i * angleStep - Math.PI / 2;
            const r = radius + 25;
            const x = center + r * Math.cos(angle);
            const y = center + r * Math.sin(angle);
            return (
                <SvgText key={i} x={x} y={y} fill={colors.dark} fontSize="12" fontWeight="bold" textAnchor="middle" alignmentBaseline="middle">
                    <TSpan x={x} dy="-6">{cat.label}</TSpan>
                    <TSpan x={x} dy="14" fill={colors.primary}>{cat.value}</TSpan>
                </SvgText>
            );
        });

        return (
            <View style={styles.radarContainer}>
                <Svg width={size} height={size}>
                    {renderGrid()}
                    {renderAxes()}
                    <Polygon points={statPoints} fill="rgba(16, 185, 129, 0.5)" stroke={colors.success} strokeWidth="2" />
                    {renderLabels()}
                </Svg>
            </View>
        );
    };

    if (loading) return <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}><ActivityIndicator size="large" color={colors.primary} /></View>;

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.avatarContainer}
                    onPress={() => Alert.alert("Profil Fotoğrafı", "Nasıl güncellemek istersiniz?", [
                        { text: "Galeriden Seç", onPress: pickImage },
                        { text: "Fotoğraf Çek", onPress: takePhoto },
                        { text: "İptal", style: "cancel" }
                    ])}
                >
                    <Image source={{ uri: avatarUrl }} style={styles.profileImage} />
                    {!avatarUrl && (
                        <View style={styles.cameraOverlay}>
                            <Camera size={28} color="white" />
                        </View>
                    )}
                    <View style={styles.positionBadge}>
                        <Text style={styles.positionBadgeText}>{stats?.position || 'MO'}</Text>
                    </View>
                </TouchableOpacity>

                {uploadingAvatar && (
                    <View style={styles.uploadingOverlay}>
                        <ActivityIndicator size="large" color={colors.primary} />
                        <Text style={{ color: 'white', marginTop: 10 }}>Yükleniyor...</Text>
                    </View>
                )}

                {stats?.alt_positions && stats.alt_positions.length > 0 && (
                    <View style={styles.altPosContainer}>
                        {stats.alt_positions.map((altPos: string) => (
                            <View key={altPos} style={styles.altPosBadge}>
                                <Text style={styles.altPosBadgeText}>{altPos}</Text>
                            </View>
                        ))}
                    </View>
                )}

                <Text style={styles.profileName}>{user?.fullName || 'Kullanıcı'}</Text>
                <Text style={styles.profileEmail}>{user?.email || 'email@yok.com'}</Text>

                {/* YENİ: MAÇIN YILDIZI (MOTM) GÖSTERGESİ */}
                {stats?.motm_count > 0 && (
                    <View style={styles.motmBadgeContainer}>
                        <Star size={18} color="#FCD34D" fill="#FCD34D" />
                        <Text style={styles.motmBadgeText}>
                            {stats.motm_count} Kez Maçın Yıldızı
                        </Text>
                    </View>
                )}

            </View>

            <View style={styles.badgesContainer}>
                <Text style={styles.badgesSectionTitle}>Başarılar & Rozetler</Text>
                {[1, 2, 3, 4].map(cat => {
                    const catBadges = BADGE_DEFINITIONS.filter(b => b.category === cat);
                    const catName = cat === 1 ? 'Bireysel Performans ve Kariyer' : cat === 2 ? 'Kaptanlık ve Takım Başarıları' : cat === 3 ? 'Centilmenlik ve Topluluk' : 'Turnuva ve Tesis';
                    return (
                        <View key={cat} style={{ marginBottom: 20 }}>
                            <Text style={{ fontWeight: 'bold', color: colors.secondary, marginBottom: 10, marginLeft: 20 }}>{catName}</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 10 }}>
                                {catBadges.map(badgeDef => {
                                    const isEarned = userBadges.includes(badgeDef.key);
                                    const IconComponent = badgeDef.icon;
                                    return (
                                        <TouchableOpacity
                                            key={badgeDef.key}
                                            style={[styles.badgeCard, !isEarned && styles.badgeCardLocked]}
                                            onPress={() => setSelectedBadge({ ...badgeDef, earned: isEarned })}
                                        >
                                            <View style={[styles.badgeIconBg, { backgroundColor: isEarned ? badgeDef.color : '#e0e0e0' }]}>
                                                {isEarned ? <IconComponent size={24} color="white" /> : <Lock size={24} color="#999" />}
                                            </View>
                                            <Text style={styles.badgeTitle} numberOfLines={1}>{badgeDef.title}</Text>
                                            <Text style={styles.badgeDesc} numberOfLines={2}>{isEarned ? badgeDef.desc : 'Kilitli Görev'}</Text>
                                        </TouchableOpacity>
                                    )
                                })}
                            </ScrollView>
                        </View>
                    );
                })}
            </View>

            <View style={styles.skillsCard}>
                <View style={styles.skillsHeader}>
                    <Target size={24} color={colors.primary} />
                    <Text style={styles.skillsTitle}>Yetenek Profili</Text>
                    <TouchableOpacity onPress={() => setStatsModalVisible(true)} style={styles.editSkillsBtn}>
                        <Edit3 size={16} color={colors.primary} />
                    </TouchableOpacity>
                </View>
                <RadarChart />
            </View>

            <View style={styles.menuContainer}>
                {renderMenuItem(<Shield size={20} color={colors.primary} />, "Takımımı Yönet", () => {
                    if (!myTeamId) {
                        Alert.alert("Takım Bulunamadı", "Önce bir takım kurmanız veya bir takıma katılmanız gerekiyor.");
                        return;
                    }
                    router.push((`/main/lineup?teamId=${myTeamId}`) as any);
                })}
                {renderMenuItem(<Camera size={20} color={colors.primary} />, "Profil Fotoğrafı", () => Alert.alert("Profil Fotoğrafı", "Nasıl güncellemek istersiniz?", [
                    { text: "Galeriden Seç", onPress: pickImage },
                    { text: "Fotoğraf Çek", onPress: takePhoto },
                    { text: "İptal", style: "cancel" }
                ]))}
                {renderMenuItem(<Settings size={20} color={colors.primary} />, "Ayarlar", () => setSettingsModalVisible(true))}
            </View>

            <View style={styles.logoutContainer}>
                {renderMenuItem(<LogOut size={20} color={colors.danger} />, "Çıkış Yap", handleLogout)}
            </View>

            <Modal animationType="slide" transparent={true} visible={statsModalVisible} onRequestClose={() => setStatsModalVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalView, { maxHeight: '90%' }]}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Profili Düzenle</Text>
                            <TouchableOpacity onPress={() => setStatsModalVisible(false)}><X size={24} color={colors.dark} /></TouchableOpacity>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false}>
                            <Text style={styles.label}>Ana Mevkiniz:</Text>
                            <View style={styles.positionSelector}>
                                {POSITIONS.map(pos => (
                                    <TouchableOpacity
                                        key={pos}
                                        style={[styles.posBtn, editStats.position === pos && styles.posBtnActive]}
                                        onPress={() => handleMainPositionChange(pos)}
                                    >
                                        <Text style={[styles.posBtnText, editStats.position === pos && { color: 'white' }]}>{pos}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <Text style={styles.label}>Alternatif Mevkiler (Max 3):</Text>
                            <View style={styles.positionSelector}>
                                {POSITIONS.map(pos => {
                                    const isSelected = editStats.alt_positions?.includes(pos);
                                    const isMain = editStats.position === pos;
                                    return (
                                        <TouchableOpacity
                                            key={`alt-${pos}`}
                                            style={[styles.altPosBtn, isSelected && styles.altPosBtnActive, isMain && { opacity: 0.4 }]}
                                            onPress={() => toggleAltPosition(pos)}
                                            disabled={isMain}
                                        >
                                            <Text style={[styles.altPosBtnText, isSelected && { color: 'white' }]}>{pos}</Text>
                                        </TouchableOpacity>
                                    )
                                })}
                            </View>

                            <View style={styles.pointsHeader}>
                                <Text style={[styles.label, { marginBottom: 0 }]}>Nitelikleriniz</Text>
                                <Text style={styles.pointsRemaining}>
                                    Kalan Puan: <Text style={{ color: remainingPoints === 0 ? colors.danger : colors.success }}>{remainingPoints}</Text>
                                </Text>
                            </View>

                            <View style={styles.statsEditContainer}>
                                {STAT_CONFIG.map((stat) => {
                                    const val = editStats[stat.key] || 50;
                                    return (
                                        <View key={stat.key} style={styles.statSliderRow}>
                                            <View style={styles.statLabelContainer}>
                                                <Text style={styles.statEditLabel}>{stat.label}</Text>
                                                <Text style={styles.statEditValue}>{val}</Text>
                                            </View>
                                            <Slider
                                                style={{ width: '100%', height: 40 }}
                                                minimumValue={10}
                                                maximumValue={99}
                                                step={1}
                                                value={val}
                                                onValueChange={(newVal) => {
                                                    const roundedVal = Math.round(newVal);
                                                    setEditStats((prev: any) => {
                                                        const sumOthers = STAT_KEYS.reduce((sum, key) => key !== stat.key ? sum + (prev[key] || 50) : sum, 0);
                                                        const maxAllowed = Math.min(99, MAX_TOTAL_POINTS - sumOthers);
                                                        const finalVal = Math.min(roundedVal, maxAllowed);
                                                        return { ...prev, [stat.key]: finalVal };
                                                    });
                                                }}
                                                minimumTrackTintColor={colors.primary}
                                                maximumTrackTintColor="#d3d3d3"
                                                thumbTintColor={colors.primary}
                                            />
                                        </View>
                                    );
                                })}
                            </View>

                            <TouchableOpacity style={styles.saveButton} onPress={handleSaveStats} disabled={savingStats}>
                                {savingStats ? <ActivityIndicator color="white" /> : (
                                    <>
                                        <Zap size={20} color="white" style={{ marginRight: 8 }} />
                                        <Text style={styles.saveButtonText}>Güncelle ve Kaydet</Text>
                                    </>
                                )}
                            </TouchableOpacity>
                            <View style={{ height: 40 }} />
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            <Modal animationType="slide" transparent={true} visible={settingsModalVisible} onRequestClose={() => setSettingsModalVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalView, { maxHeight: '80%' }]}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Ayarlar</Text>
                            <TouchableOpacity onPress={() => setSettingsModalVisible(false)}>
                                <X size={24} color={colors.dark} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <View style={styles.settingsMenuContainer}>
                                <View style={{ paddingVertical: 15, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                                        <Moon size={20} color={colors.primary} />
                                        <Text style={{ marginLeft: 15, fontSize: 16, color: colors.dark, fontWeight: '500' }}>Tema Görünümü</Text>
                                    </View>
                                    <View style={{ flexDirection: 'row', backgroundColor: '#f0f0f0', borderRadius: 10, overflow: 'hidden' }}>
                                        {(["light", "dark", "system"] as const).map(t => (
                                            <TouchableOpacity
                                                key={t}
                                                style={{ flex: 1, paddingVertical: 10, alignItems: 'center', backgroundColor: theme === t ? colors.primary : 'transparent' }}
                                                onPress={() => setTheme(t)}
                                            >
                                                <Text style={{ color: theme === t ? 'white' : colors.secondary, fontWeight: 'bold' }}>
                                                    {t === 'light' ? 'Açık' : t === 'dark' ? 'Koyu' : 'Sistem'}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>

                                {renderMenuItem(<User size={20} color={colors.primary} />, "Hesap Bilgilerini Güncelle", () => console.log("Hesap Bilgileri tıklandı"))}
                                {renderMenuItem(<Bell size={20} color={colors.primary} />, "Bildirim Ayarları", () => console.log("Bildirim Ayarları tıklandı"))}
                                {renderMenuItem(<Lock size={20} color={colors.primary} />, "Şifre Değiştir", () => console.log("Şifre Değiştir tıklandı"))}
                                {renderMenuItem(<FileText size={20} color={colors.primary} />, "Gizlilik Politikası", () => console.log("Gizlilik Politikası tıklandı"))}
                                {renderMenuItem(<LogOut size={20} color={colors.danger} />, "Çıkış Yap", () => {
                                    setSettingsModalVisible(false);
                                    handleLogout();
                                })}
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {selectedBadge && (
                <Modal transparent animationType="fade" visible={!!selectedBadge} onRequestClose={() => setSelectedBadge(null)}>
                    <TouchableOpacity style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }} onPress={() => setSelectedBadge(null)} activeOpacity={1}>
                        <View style={{ backgroundColor: colors.card, padding: 30, borderRadius: 20, alignItems: 'center', width: '80%' }}>
                            <View style={{ backgroundColor: selectedBadge.earned ? selectedBadge.color : '#eee', padding: 20, borderRadius: 50, marginBottom: 15 }}>
                                <selectedBadge.icon size={64} color={selectedBadge.earned ? 'white' : '#999'} />
                            </View>
                            <Text style={{ fontSize: 22, fontWeight: 'bold', color: selectedBadge.earned ? colors.dark : '#666', marginBottom: 10, textAlign: 'center' }}>{selectedBadge.title}</Text>
                            <Text style={{ fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 20 }}>{selectedBadge.desc}</Text>
                            <Text style={{ fontSize: 16, fontWeight: 'bold', color: selectedBadge.earned ? colors.success : '#999' }}>
                                {selectedBadge.earned ? '✓ Kazanıldı' : '🔒 Henüz Kazanılmadı'}
                            </Text>
                        </View>
                    </TouchableOpacity>
                </Modal>
            )}

            {newBadgesEarned.length > 0 && (
                <Modal transparent animationType="fade" visible={newBadgesEarned.length > 0}>
                    <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' }}>
                        <ConfettiCannon count={200} origin={{ x: -10, y: 0 }} fallSpeed={2000} fadeOut />
                        <View style={{ backgroundColor: colors.card, padding: 30, borderRadius: 20, alignItems: 'center', width: '85%' }}>
                            <Text style={{ fontSize: 28, fontWeight: 'bold', marginBottom: 10, color: colors.primary }}>Tebrikler!</Text>
                            <Text style={{ fontSize: 16, color: '#666', marginBottom: 20, textAlign: 'center' }}>Yeni başarıların kilidini açtın!</Text>
                            <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
                                {newBadgesEarned.map(b => (
                                    <View key={b.key} style={{ alignItems: 'center', marginBottom: 20 }}>
                                        <View style={{ backgroundColor: b.color, padding: 15, borderRadius: 40 }}>
                                            <b.icon size={48} color="white" />
                                        </View>
                                        <Text style={{ fontSize: 20, fontWeight: 'bold', color: b.color, marginTop: 10, textAlign: 'center' }}>{b.title}</Text>
                                        <Text style={{ fontSize: 14, color: '#666', marginTop: 5, textAlign: 'center' }}>{b.desc}</Text>
                                    </View>
                                ))}
                            </ScrollView>
                            <TouchableOpacity onPress={() => setNewBadgesEarned([])} style={{ marginTop: 20, backgroundColor: colors.primary, paddingHorizontal: 40, paddingVertical: 12, borderRadius: 25 }}>
                                <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 18 }}>Harika!</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
            )}

        </ScrollView>
    );
};

const createStyles = (colors: any, isDark: boolean) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { backgroundColor: colors.primary, paddingTop: 60, paddingBottom: 30, alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30, elevation: 5, zIndex: 10 },
    avatarContainer: { position: 'relative', marginBottom: 10, alignItems: 'center' },
    profileImage: { width: 110, height: 110, borderRadius: 55, borderWidth: 3, borderColor: colors.white, backgroundColor: '#f0f0f0' },
    cameraOverlay: { position: 'absolute', width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', zIndex: 5 },
    uploadingOverlay: { position: 'absolute', width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', zIndex: 10 },

    positionBadge: { position: 'absolute', bottom: -10, backgroundColor: colors.warning, paddingHorizontal: 15, paddingVertical: 5, borderRadius: 15, borderWidth: 2, borderColor: colors.white },
    positionBadgeText: { color: colors.white, fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' },

    altPosContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 15, marginBottom: 10, gap: 8, paddingHorizontal: 20 },
    altPosBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
    altPosBadgeText: { color: colors.white, fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' },

    profileName: { fontSize: 24, fontWeight: 'bold', color: colors.white },
    profileEmail: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 5 },

    // YENİ: MOTM Rozeti Stilleri
    motmBadgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(245, 158, 11, 0.2)', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, marginTop: 15, borderWidth: 1, borderColor: '#FCD34D' },
    motmBadgeText: { color: '#FCD34D', fontWeight: 'bold', marginLeft: 8, fontSize: 14 },

    badgesContainer: { marginTop: 15, marginBottom: 5 },
    badgesSectionTitle: { fontSize: 18, fontWeight: 'bold', color: colors.dark, marginLeft: 20, marginBottom: 15 },
    badgeCard: { width: 100, alignItems: 'center', marginRight: 15, backgroundColor: colors.card, padding: 10, borderRadius: 15, elevation: 2 },
    badgeCardLocked: { opacity: 0.6, backgroundColor: '#f0f0f0' },
    badgeIconBg: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 8, elevation: 3 },
    badgeTitle: { fontSize: 12, fontWeight: 'bold', color: colors.dark, textAlign: 'center', marginBottom: 2 },
    badgeDesc: { fontSize: 9, color: colors.secondary, textAlign: 'center' },

    skillsCard: { backgroundColor: colors.white, marginHorizontal: 20, marginTop: 10, borderRadius: 20, padding: 20, elevation: 5 },
    skillsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    skillsTitle: { fontSize: 18, fontWeight: 'bold', color: colors.dark, flex: 1, marginLeft: 10 },
    editSkillsBtn: { padding: 8, backgroundColor: '#eff6ff', borderRadius: 10 },
    radarContainer: { alignItems: 'center', marginVertical: 10 },

    menuContainer: { marginTop: 20, marginHorizontal: 20, backgroundColor: colors.white, borderRadius: 15, overflow: 'hidden', elevation: 2 },
    menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
    menuItemText: { flex: 1, marginLeft: 15, fontSize: 16, color: colors.dark, fontWeight: '500' },
    logoutContainer: { marginTop: 15, marginHorizontal: 20, marginBottom: 30, backgroundColor: colors.white, borderRadius: 15, overflow: 'hidden', elevation: 2 },

    modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalView: { backgroundColor: colors.card, borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 25 },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 22, fontWeight: 'bold', color: colors.dark },
    label: { marginBottom: 10, fontWeight: 'bold', color: colors.dark, fontSize: 15 },

    positionSelector: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 15 },
    posBtn: { width: '23%', paddingVertical: 10, backgroundColor: '#f0f0f0', borderRadius: 10, alignItems: 'center', marginBottom: 5 },
    posBtnActive: { backgroundColor: colors.warning },
    posBtnText: { fontWeight: 'bold', color: colors.secondary, fontSize: 12 },

    altPosBtn: { width: '23%', paddingVertical: 10, backgroundColor: '#f9f9f9', borderRadius: 10, alignItems: 'center', marginBottom: 5, borderWidth: 1, borderColor: '#ddd', borderStyle: 'dashed' },
    altPosBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary, borderStyle: 'solid' },
    altPosBtnText: { fontWeight: '600', color: colors.secondary, fontSize: 12 },

    pointsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 10 },
    pointsRemaining: { fontSize: 14, fontWeight: 'bold', color: colors.secondary },

    statsEditContainer: { backgroundColor: '#f9f9f9', borderRadius: 15, padding: 15, marginBottom: 20 },

    statSliderRow: { marginBottom: 15 },
    statLabelContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: -5 },
    statEditLabel: { fontSize: 14, fontWeight: '600', color: colors.dark },
    statEditValue: { fontSize: 16, fontWeight: 'bold', color: colors.primary },

    saveButton: { backgroundColor: colors.success, padding: 15, borderRadius: 15, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginBottom: 20 },
    saveButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
    settingsMenuContainer: { backgroundColor: colors.white, borderRadius: 15, overflow: 'hidden' }
});

export default ProfileScreen;