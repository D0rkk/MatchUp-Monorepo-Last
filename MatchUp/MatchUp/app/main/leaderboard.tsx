import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import Colors from '../../src/constants/Colors';
import { ArrowLeft, Trophy, ShieldCheck, Zap, Medal } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { getLeaderboard } from '../../src/api/teamApi';

export default function LeaderboardScreen() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    
    // Sekmeler: 'quality' (Oyun Gücü) veya 'fairplay' (Centilmenlik)
    const [activeTab, setActiveTab] = useState<'quality' | 'fairplay'>('quality');
    
    const [qualityList, setQualityList] = useState<any[]>([]);
    const [fairPlayList, setFairPlayList] = useState<any[]>([]);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                const data = await getLeaderboard();
                setQualityList(data.quality || []);
                setFairPlayList(data.fairPlay || []);
            } catch (error) {
                console.error("Sıralama çekilemedi", error);
            } finally {
                setLoading(false);
            }
        };
        fetchLeaderboard();
    }, []);

    const activeList = activeTab === 'quality' ? qualityList : fairPlayList;
    const scoreKey = activeTab === 'quality' ? 'quality_score' : 'fair_play_score';
    const activeColor = activeTab === 'quality' ? '#F59E0B' : Colors.success; // Turuncu vs Yeşil

    // İLK 3 İÇİN KÜRSÜ (PODIUM) BİLEŞENİ
    const renderPodium = () => {
        if (activeList.length === 0) return null; // Hiç takım yoksa boş dön

        const first = activeList[0];
        const second = activeList.length > 1 ? activeList[1] : null;
        const third = activeList.length > 2 ? activeList[2] : null;

        return (
            <View style={styles.podiumContainer}>
                {/* 2. SIRA (GÜMÜŞ) */}
                {second ? (
                    <View style={[styles.podiumItem, { marginTop: 40 }]}>
                        <View style={styles.avatarWrapper}>
                            <Image source={{ uri: second.logo_url || "https://ui-avatars.com/api/?name=" + second.name }} style={styles.podiumAvatar} />
                            <View style={[styles.rankBadge, {backgroundColor: '#9CA3AF'}]}><Text style={styles.rankBadgeText}>2</Text></View>
                        </View>
                        <Text style={styles.podiumName} numberOfLines={1}>{second.name}</Text>
                        <View style={styles.podiumScoreBox}>
                            <Text style={[styles.podiumScore, {color: activeColor}]}>{Number(second[scoreKey]).toFixed(1)}</Text>
                        </View>
                    </View>
                ) : <View style={styles.podiumItem} />}

                {/* 1. SIRA (ALTIN) */}
                {first && (
                    <View style={[styles.podiumItem, { zIndex: 10 }]}>
                        <CrownIcon color="#FCD34D" />
                        <View style={[styles.avatarWrapper, { transform: [{ scale: 1.2 }], marginBottom: 15 }]}>
                            <Image source={{ uri: first.logo_url || "https://ui-avatars.com/api/?name=" + first.name }} style={[styles.podiumAvatar, {borderColor: '#FCD34D', borderWidth: 3}]} />
                            <View style={[styles.rankBadge, {backgroundColor: '#FCD34D'}]}><Text style={styles.rankBadgeText}>1</Text></View>
                        </View>
                        <Text style={[styles.podiumName, {fontWeight: 'bold', fontSize: 16}]} numberOfLines={1}>{first.name}</Text>
                        <View style={[styles.podiumScoreBox, {backgroundColor: activeColor}]}>
                            <Text style={[styles.podiumScore, {color: 'white'}]}>{Number(first[scoreKey]).toFixed(1)}</Text>
                        </View>
                    </View>
                )}

                {/* 3. SIRA (BRONZ) */}
                {third ? (
                    <View style={[styles.podiumItem, { marginTop: 60 }]}>
                        <View style={styles.avatarWrapper}>
                            <Image source={{ uri: third.logo_url || "https://ui-avatars.com/api/?name=" + third.name }} style={styles.podiumAvatar} />
                            <View style={[styles.rankBadge, {backgroundColor: '#D97706'}]}><Text style={styles.rankBadgeText}>3</Text></View>
                        </View>
                        <Text style={styles.podiumName} numberOfLines={1}>{third.name}</Text>
                        <View style={styles.podiumScoreBox}>
                            <Text style={[styles.podiumScore, {color: activeColor}]}>{Number(third[scoreKey]).toFixed(1)}</Text>
                        </View>
                    </View>
                ) : <View style={styles.podiumItem} />}
            </View>
        );
    };

    // LİSTE ELEMANI BİLEŞENİ (4. ve Sonrası)
    const renderListItem = (team: any, index: number) => {
        if (index < 3) return null; // İlk 3 kürsüde zaten

        return (
            <View key={team.id} style={styles.listItem}>
                <Text style={styles.listRank}>{index + 1}</Text>
                <Image source={{ uri: team.logo_url || "https://ui-avatars.com/api/?name=" + team.name }} style={styles.listAvatar} />
                <View style={{flex: 1, marginLeft: 15}}>
                    <Text style={styles.listName}>{team.name}</Text>
                    <Text style={styles.listMatchCount}>{team.rating_count} Değerlendirme</Text>
                </View>
                <View style={[styles.listScoreBox, {backgroundColor: activeTab === 'quality' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)'}]}>
                    <Text style={[styles.listScore, {color: activeColor}]}>{Number(team[scoreKey]).toFixed(1)}</Text>
                    <StarIcon color={activeColor} />
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* ÜST BAR */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft size={24} color={Colors.white} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Şehir Ligi Sıralaması</Text>
                <View style={{width: 24}} />
            </View>

            {/* SEKMELER (TABS) */}
            <View style={styles.tabContainer}>
                <TouchableOpacity 
                    style={[styles.tabButton, activeTab === 'quality' && styles.tabActiveQuality]}
                    onPress={() => setActiveTab('quality')}
                >
                    <Zap size={18} color={activeTab === 'quality' ? 'white' : Colors.secondary} style={{marginRight: 8}} />
                    <Text style={[styles.tabText, activeTab === 'quality' && {color: 'white'}]}>En Güçlüler</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                    style={[styles.tabButton, activeTab === 'fairplay' && styles.tabActiveFairplay]}
                    onPress={() => setActiveTab('fairplay')}
                >
                    <ShieldCheck size={18} color={activeTab === 'fairplay' ? 'white' : Colors.secondary} style={{marginRight: 8}} />
                    <Text style={[styles.tabText, activeTab === 'fairplay' && {color: 'white'}]}>En Centilmenler</Text>
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>
            ) : activeList.length === 0 ? (
                <View style={styles.center}>
                    <Trophy size={50} color="#ddd" style={{marginBottom: 10}} />
                    <Text style={styles.emptyText}>Henüz listeye giren takım yok.</Text>
                    <Text style={styles.emptySubText}>Maç yapıp değerlendirme aldıkça sıralama oluşur.</Text>
                </View>
            ) : (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: 30}}>
                    {/* KÜRSÜ (İLK 3) - Artık 1 takım olsa bile çalışacak */}
                    {renderPodium()}

                    {/* DİĞERLERİ LİSTESİ */}
                    <View style={styles.listContainer}>
                        {activeList.map((team, index) => renderListItem(team, index))}
                    </View>
                </ScrollView>
            )}
        </View>
    );
}

// Ufak İkon Bileşenleri
const CrownIcon = ({color}: {color: string}) => <View style={{marginBottom: -10, zIndex: 1}}><Medal size={30} color={color} fill={color} /></View>;
const StarIcon = ({color}: {color: string}) => <Zap size={12} color={color} fill={color} style={{marginLeft: 2}} />;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f6f8' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.primary, paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, elevation: 5 },
    backButton: { padding: 5 },
    headerTitle: { fontSize: 22, fontWeight: 'bold', color: Colors.white },

    tabContainer: { flexDirection: 'row', marginHorizontal: 20, marginTop: 20, backgroundColor: 'white', borderRadius: 15, elevation: 2, padding: 5 },
    tabButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 12 },
    tabActiveQuality: { backgroundColor: '#F59E0B' },
    tabActiveFairplay: { backgroundColor: Colors.success },
    tabText: { fontSize: 14, fontWeight: 'bold', color: Colors.secondary },

    emptyText: { fontSize: 18, fontWeight: 'bold', color: Colors.dark },
    emptySubText: { fontSize: 13, color: Colors.secondary, marginTop: 5 },

    // KÜRSÜ STİLLERİ
    podiumContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', marginTop: 30, marginBottom: 20, paddingHorizontal: 10, height: 200 },
    podiumItem: { alignItems: 'center', width: '30%', marginHorizontal: 5 },
    avatarWrapper: { position: 'relative', marginBottom: 10 },
    podiumAvatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#eee', borderWidth: 2, borderColor: 'white' },
    rankBadge: { position: 'absolute', bottom: -5, alignSelf: 'center', width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'white' },
    rankBadgeText: { color: 'white', fontSize: 12, fontWeight: 'bold' },
    podiumName: { fontSize: 13, fontWeight: '600', color: Colors.dark, marginBottom: 5, textAlign: 'center' },
    podiumScoreBox: { backgroundColor: 'white', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 15, elevation: 2 },
    podiumScore: { fontSize: 14, fontWeight: 'bold' },

    // LİSTE STİLLERİ
    listContainer: { backgroundColor: 'white', marginHorizontal: 20, borderRadius: 20, paddingVertical: 10, elevation: 2 },
    listItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
    listRank: { fontSize: 16, fontWeight: 'bold', color: Colors.secondary, width: 30 },
    listAvatar: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: '#eee' },
    listName: { fontSize: 16, fontWeight: 'bold', color: Colors.dark },
    listMatchCount: { fontSize: 12, color: Colors.secondary, marginTop: 2 },
    listScoreBox: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
    listScore: { fontSize: 15, fontWeight: 'bold' }
});