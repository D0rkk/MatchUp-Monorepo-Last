import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator, Alert, Modal, ScrollView, TextInput } from 'react-native';
import Colors from '../../src/constants/Colors';
import { ArrowLeft, Search, UserPlus, X, Target } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { getFreeAgents, invitePlayer } from '../../src/api/teamApi';
import { reportUser, blockUser } from '../../src/api/userApi';
import Svg, { Polygon, Line, Text as SvgText, TSpan } from 'react-native-svg';

const POSITIONS = ['TÜMÜ', 'KL', 'SLB', 'STP', 'SGB', 'MOO', 'MDO', 'MO', 'SLO', 'SGO', 'SGK', 'SLK', 'SNT'];

export default function DiscoverScreen() {
    const router = useRouter();
    const [allPlayers, setAllPlayers] = useState<any[]>([]);
    const [filteredPlayers, setFilteredPlayers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedFilter, setSelectedFilter] = useState('TÜMÜ');

    // Seçili oyuncunun detay modali
    const [selectedPlayer, setSelectedPlayer] = useState<any | null>(null);

    // Şikayet Modali
    const [reportModalVisible, setReportModalVisible] = useState(false);
    const [reportReason, setReportReason] = useState('');

    useEffect(() => {
        const fetchPlayers = async () => {
            try {
                const data = await getFreeAgents();
                setAllPlayers(data);
                setFilteredPlayers(data);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetchPlayers();
    }, []);

    // Filtreleme mantığı
    const handleFilter = (pos: string) => {
        setSelectedFilter(pos);
        if (pos === 'TÜMÜ') {
            setFilteredPlayers(allPlayers);
        } else {
            // Ana pozisyonu veya alternatif pozisyonlarından biri uyuşuyorsa listele
            const filtered = allPlayers.filter(p => 
                p.position === pos || (p.alt_positions && p.alt_positions.includes(pos))
            );
            setFilteredPlayers(filtered);
        }
    };

    const handleInvite = async (userId: number, userName: string) => {
        Alert.alert("Davet Gönder", `${userName} adlı oyuncuyu takımına davet etmek istiyor musun?`, [
            { text: "Vazgeç", style: "cancel" },
            { text: "Davet Et", onPress: async () => {
                try {
                    await invitePlayer(userId);
                    Alert.alert("Başarılı", "Davetiye oyuncuya iletildi! 🤝");
                    setSelectedPlayer(null); // Modalı kapat
                } catch (error: any) {
                    Alert.alert("Hata", error.message || "Davet gönderilemedi. (Sadece kaptanlar davet edebilir)");
                }
            }}
        ]);
    };

    const handleMoreOptions = () => {
        if (!selectedPlayer) return;
        Alert.alert(
            "Seçenekler",
            `${selectedPlayer.full_name} için işlem seçin:`,
            [
                { text: "İptal", style: "cancel" },
                {
                    text: "Şikayet Et",
                    onPress: () => {
                        setReportReason('');
                        setReportModalVisible(true);
                    }
                },
                {
                    text: "Engelle",
                    style: "destructive",
                    onPress: handleBlock
                }
            ]
        );
    };

    const submitReport = async () => {
        if (!reportReason.trim()) return Alert.alert("Hata", "Lütfen bir sebep belirtin.");
        try {
            await reportUser(selectedPlayer.id, reportReason);
            Alert.alert("Başarılı", "Şikayetiniz incelemek üzere iletildi.");
            setReportModalVisible(false);
        } catch (error: any) {
            Alert.alert("Hata", error.message || "Şikayet gönderilemedi.");
        }
    };

    const handleBlock = () => {
        if (!selectedPlayer) return;
        Alert.alert(
            "Emin misiniz?",
            `${selectedPlayer.full_name} adlı kullanıcıyı engellemek istediğinize emin misiniz? Onu bir daha göremezsiniz.`,
            [
                { text: "Vazgeç", style: "cancel" },
                {
                    text: "Engelle",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await blockUser(selectedPlayer.id);
                            Alert.alert("Başarılı", "Kullanıcı engellendi.");
                            setSelectedPlayer(null);
                            // Listeden çıkar
                            setAllPlayers(prev => prev.filter(p => p.id !== selectedPlayer.id));
                            setFilteredPlayers(prev => prev.filter(p => p.id !== selectedPlayer.id));
                        } catch (error: any) {
                            Alert.alert("Hata", error.message || "Kullanıcı engellenemedi.");
                        }
                    }
                }
            ]
        );
    };

    // ÖRÜMCEK AĞI (SADECE GÖSTERİM)
    const RadarChart = ({ stats }: { stats: any }) => {
        if (!stats) return null;
        const size = 200; const center = size / 2; const radius = 60; 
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
                <SvgText key={i} x={x} y={y} fill={Colors.dark} fontSize="10" fontWeight="bold" textAnchor="middle" alignmentBaseline="middle">
                    <TSpan x={x} dy="-6">{cat.label}</TSpan>
                    <TSpan x={x} dy="14" fill={Colors.primary}>{cat.value}</TSpan>
                </SvgText>
            );
        });

        return (
            <View style={{ alignItems: 'center', marginVertical: 10 }}>
                <Svg width={size} height={size}>
                    {renderGrid()}
                    {renderAxes()}
                    <Polygon points={statPoints} fill="rgba(16, 185, 129, 0.5)" stroke={Colors.success} strokeWidth="2" />
                    {renderLabels()}
                </Svg>
            </View>
        );
    };

    const renderPlayerCard = ({ item }: { item: any }) => (
        <TouchableOpacity style={styles.playerCard} onPress={() => setSelectedPlayer(item)}>
            <View style={styles.avatarContainer}>
                <Image source={{ uri: item.avatar_url || "https://models.readyplayer.me/64b5853a00959441295321e2.png?bodyType=halfbody" }} style={styles.avatar} />
                <View style={styles.badgeContainer}>
                    <Text style={styles.badgeText}>{item.position || 'MO'}</Text>
                </View>
            </View>
            
            <View style={styles.playerInfo}>
                <Text style={styles.playerName}>{item.full_name}</Text>
                {/* Alternatif mevkileri küçük göster */}
                {item.alt_positions && item.alt_positions.length > 0 ? (
                    <Text style={styles.altPosText}>Ayrıca oynar: {item.alt_positions.join(', ')}</Text>
                ) : (
                    <Text style={styles.altPosText}>Sadece Ana Mevki</Text>
                )}
            </View>
            
            <View style={styles.viewProfileBtn}>
                <Text style={styles.viewProfileBtnText}>İncele</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft size={24} color={Colors.dark} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Transfer Pazarı</Text>
                <Search size={24} color={Colors.dark} />
            </View>

            {/* FİLTRELEME ÇUBUĞU */}
            <View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
                    {POSITIONS.map(pos => (
                        <TouchableOpacity 
                            key={pos} 
                            style={[styles.filterBtn, selectedFilter === pos && styles.filterBtnActive]}
                            onPress={() => handleFilter(pos)}
                        >
                            <Text style={[styles.filterBtnText, selectedFilter === pos && {color: 'white'}]}>{pos}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <Text style={styles.description}>
                Takımı olmayan oyuncuları keşfet ve onları takımına davet et!
            </Text>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : filteredPlayers.length === 0 ? (
                <View style={styles.center}>
                    <Text style={styles.emptyText}>Bu kriterlere uygun oyuncu bulunamadı.</Text>
                </View>
            ) : (
                <FlatList
                    data={filteredPlayers}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderPlayerCard}
                    contentContainerStyle={styles.listContainer}
                />
            )}

            {/* OYUNCU DETAY MODALI (SCOUTING) */}
            <Modal animationType="slide" transparent={true} visible={!!selectedPlayer} onRequestClose={() => setSelectedPlayer(null)}>
                <View style={styles.modalOverlay}>
                    {selectedPlayer && (
                        <View style={styles.modalView}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Oyuncu Raporu</Text>
                                <View style={{ flexDirection: 'row', gap: 15, alignItems: 'center' }}>
                                    <TouchableOpacity onPress={handleMoreOptions}>
                                        <Text style={{ fontSize: 24, color: Colors.dark, fontWeight: 'bold', paddingBottom: 10 }}>...</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => setSelectedPlayer(null)}>
                                        <X size={24} color={Colors.dark} />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <ScrollView showsVerticalScrollIndicator={false}>
                                <View style={styles.modalProfileHeader}>
                                    <Image source={{ uri: selectedPlayer.avatar_url || "https://models.readyplayer.me/64b5853a00959441295321e2.png?bodyType=halfbody" }} style={styles.modalAvatar} />
                                    <Text style={styles.modalPlayerName}>{selectedPlayer.full_name}</Text>
                                    
                                    <View style={styles.modalPositionsRow}>
                                        <View style={styles.modalMainPosBadge}>
                                            <Text style={styles.modalMainPosText}>{selectedPlayer.position || 'MO'}</Text>
                                        </View>
                                        {selectedPlayer.alt_positions && selectedPlayer.alt_positions.map((alt: string) => (
                                            <View key={alt} style={styles.modalAltPosBadge}>
                                                <Text style={styles.modalAltPosText}>{alt}</Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>

                                <View style={styles.skillsCard}>
                                    <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 5}}>
                                        <Target size={20} color={Colors.primary} />
                                        <Text style={{fontWeight: 'bold', fontSize: 16, marginLeft: 5}}>Yetenek Analizi</Text>
                                    </View>
                                    {/* ÖRÜMCEK AĞI BURADA */}
                                    <RadarChart stats={selectedPlayer} />
                                </View>

                                <TouchableOpacity 
                                    style={styles.inviteButton} 
                                    onPress={() => handleInvite(selectedPlayer.id, selectedPlayer.full_name)}
                                >
                                    <UserPlus size={20} color={Colors.white} style={{marginRight: 10}} />
                                    <Text style={styles.inviteButtonText}>Takıma Davet Et</Text>
                                </TouchableOpacity>
                            </ScrollView>
                        </View>
                    )}
                </View>
            </Modal>

            {/* ŞİKAYET MODALI */}
            <Modal animationType="fade" transparent={true} visible={reportModalVisible} onRequestClose={() => setReportModalVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={styles.reportModalView}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Kullanıcıyı Şikayet Et</Text>
                            <TouchableOpacity onPress={() => setReportModalVisible(false)}><X size={24} color={Colors.dark} /></TouchableOpacity>
                        </View>
                        <Text style={{ fontSize: 14, color: Colors.secondary, marginBottom: 15 }}>
                            Lütfen şikayet sebebinizi kısaca açıklayın.
                        </Text>
                        <TextInput
                            style={styles.reportInput}
                            placeholder="Şikayet sebebi (Örn: Uygunsuz davranış, küfür...)"
                            value={reportReason}
                            onChangeText={setReportReason}
                            multiline
                            numberOfLines={4}
                        />
                        <TouchableOpacity style={[styles.inviteButton, { backgroundColor: Colors.danger, marginTop: 10 }]} onPress={submitReport}>
                            <Text style={styles.inviteButtonText}>Şikayeti Gönder</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background, paddingTop: 50 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
    backButton: { padding: 5 },
    headerTitle: { fontSize: 22, fontWeight: 'bold', color: Colors.dark },
    description: { paddingHorizontal: 20, color: Colors.secondary, fontSize: 12, marginBottom: 10, lineHeight: 18 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyText: { color: Colors.secondary, fontSize: 16 },
    listContainer: { paddingHorizontal: 20, paddingBottom: 20 },
    
    // Filtre Barı
    filterContainer: { paddingHorizontal: 20, marginBottom: 15, maxHeight: 40 },
    filterBtn: { backgroundColor: '#e0e0e0', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, marginRight: 10, justifyContent: 'center' },
    filterBtnActive: { backgroundColor: Colors.primary },
    filterBtnText: { fontWeight: 'bold', fontSize: 12, color: Colors.secondary },

    // Oyuncu Kartı
    playerCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, padding: 15, borderRadius: 15, marginBottom: 12, elevation: 2 },
    avatarContainer: { position: 'relative' },
    avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: '#eee' },
    badgeContainer: { position: 'absolute', bottom: -5, right: -5, backgroundColor: Colors.warning, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10, borderWidth: 1, borderColor: 'white' },
    badgeText: { fontSize: 10, color: 'white', fontWeight: 'bold' },
    
    playerInfo: { flex: 1, marginLeft: 15 },
    playerName: { fontSize: 16, fontWeight: 'bold', color: Colors.dark, marginBottom: 4 },
    altPosText: { fontSize: 11, color: Colors.secondary },
    
    viewProfileBtn: { backgroundColor: '#eff6ff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15 },
    viewProfileBtnText: { color: Colors.primary, fontSize: 12, fontWeight: 'bold' },

    // Modal Stilleri
    modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalView: { backgroundColor: 'white', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 25, maxHeight: '85%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.dark },
    
    modalProfileHeader: { alignItems: 'center', marginBottom: 20 },
    modalAvatar: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: '#eee', marginBottom: 10 },
    modalPlayerName: { fontSize: 22, fontWeight: 'bold', color: Colors.dark, marginBottom: 10 },
    
    modalPositionsRow: { flexDirection: 'row', gap: 10 },
    modalMainPosBadge: { backgroundColor: Colors.warning, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 15 },
    modalMainPosText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
    modalAltPosBadge: { backgroundColor: '#f0f0f0', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 15, borderWidth: 1, borderColor: '#ddd' },
    modalAltPosText: { color: Colors.secondary, fontWeight: 'bold', fontSize: 12 },

    skillsCard: { backgroundColor: '#f9f9f9', borderRadius: 20, padding: 20, marginBottom: 20, alignItems: 'center' },

    inviteButton: { backgroundColor: Colors.success, flexDirection: 'row', paddingVertical: 15, borderRadius: 15, justifyContent: 'center', alignItems: 'center', elevation: 2, marginBottom: 20 },
    inviteButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },

    reportModalView: { backgroundColor: 'white', borderRadius: 25, padding: 25, width: '90%' },
    reportInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: 15, padding: 15, minHeight: 100, textAlignVertical: 'top', marginBottom: 15, fontSize: 15 }
});