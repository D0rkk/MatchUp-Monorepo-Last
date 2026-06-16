import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import Colors from '../../src/constants/Colors';
import { ArrowLeft, Trophy, ShieldCheck, Zap, Medal } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { getLeaderboard } from '../../src/api/teamApi';

export default function LeaderboardScreen() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    
    // Sekmeler: 'quality' (Şehir Ligi) veya 'fairplay' (Centilmenlik)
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

    // İLK 3 İÇİN KÜRSÜ (PODIUM) BİLEŞENİ
    const renderPodium = () => {
        if (activeList.length === 0) return null;

        const first = activeList[0];
        const second = activeList.length > 1 ? activeList[1] : null;
        const third = activeList.length > 2 ? activeList[2] : null;

        const getScore = (team: any) => {
            if (activeTab === 'quality') {
                return `${team.points ?? 0} Puan`;
            }
            return `${Number(team.fair_play_score).toFixed(1)} ★`;
        };

        const podiumColor = activeTab === 'quality' ? '#F59E0B' : Colors.success;

        return (
            <View style={styles.podiumContainer}>
                {/* 2. SIRA (GÜMÜŞ) */}
                {second ? (
                    <View style={[styles.podiumItem, { marginTop: 40 }]}>
                        <View style={styles.avatarWrapper}>
                            <Image source={{ uri: second.logo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(second.name)}&background=9CA3AF&color=fff` }} style={styles.podiumAvatar} />
                            <View style={[styles.rankBadge, {backgroundColor: '#9CA3AF'}]}><Text style={styles.rankBadgeText}>2</Text></View>
                        </View>
                        <Text style={styles.podiumName} numberOfLines={1}>{second.name}</Text>
                        <View style={styles.podiumScoreBox}>
                            <Text style={[styles.podiumScore, {color: podiumColor}]}>{getScore(second)}</Text>
                        </View>
                    </View>
                ) : <View style={styles.podiumItem} />}

                {/* 1. SIRA (ALTIN) */}
                {first && (
                    <View style={[styles.podiumItem, { zIndex: 10 }]}>
                        <CrownIcon color="#FCD34D" />
                        <View style={[styles.avatarWrapper, { transform: [{ scale: 1.2 }], marginBottom: 15 }]}>
                            <Image source={{ uri: first.logo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(first.name)}&background=FCD34D&color=fff` }} style={[styles.podiumAvatar, {borderColor: '#FCD34D', borderWidth: 3}]} />
                            <View style={[styles.rankBadge, {backgroundColor: '#FCD34D'}]}><Text style={styles.rankBadgeText}>1</Text></View>
                        </View>
                        <Text style={[styles.podiumName, {fontWeight: 'bold', fontSize: 16}]} numberOfLines={1}>{first.name}</Text>
                        <View style={[styles.podiumScoreBox, {backgroundColor: podiumColor}]}>
                            <Text style={[styles.podiumScore, {color: 'white'}]}>{getScore(first)}</Text>
                        </View>
                    </View>
                )}

                {/* 3. SIRA (BRONZ) */}
                {third ? (
                    <View style={[styles.podiumItem, { marginTop: 60 }]}>
                        <View style={styles.avatarWrapper}>
                            <Image source={{ uri: third.logo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(third.name)}&background=D97706&color=fff` }} style={styles.podiumAvatar} />
                            <View style={[styles.rankBadge, {backgroundColor: '#D97706'}]}><Text style={styles.rankBadgeText}>3</Text></View>
                        </View>
                        <Text style={styles.podiumName} numberOfLines={1}>{third.name}</Text>
                        <View style={styles.podiumScoreBox}>
                            <Text style={[styles.podiumScore, {color: podiumColor}]}>{getScore(third)}</Text>
                        </View>
                    </View>
                ) : <View style={styles.podiumItem} />}
            </View>
        );
    };

    // LİG TABLOSU BAŞLIĞI
    const renderTableHeader = () => (
        <View style={styles.tableHeader}>
            <Text style={[styles.thText, { flex: 0.4 }]}>#</Text>
            <Text style={[styles.thText, { flex: 3 }]}>Takım</Text>
            <Text style={styles.thText}>O</Text>
            <Text style={styles.thText}>G</Text>
            <Text style={styles.thText}>B</Text>
            <Text style={styles.thText}>M</Text>
            <Text style={styles.thText}>Av</Text>
            {activeTab === 'quality' ? (
                <Text style={[styles.thText, styles.thPoints]}>P</Text>
            ) : (
                <Text style={[styles.thText, styles.thPoints]}>FP</Text>
            )}
        </View>
    );

    // LİSTE ELEMANI (4. ve Sonrası)
    const renderListItem = (team: any, index: number) => {
        if (index < 3) return null;

        const goalDiff = (team.goal_diff ?? (team.goals_for - team.goals_against)) || 0;
        const diffStr = goalDiff > 0 ? `+${goalDiff}` : `${goalDiff}`;
        const diffColor = goalDiff > 0 ? Colors.success : goalDiff < 0 ? Colors.danger : Colors.secondary;

        return (
            <View key={team.id} style={styles.tableRow}>
                <Text style={[styles.tdText, { flex: 0.4 }]}>{index + 1}</Text>
                <View style={{ flex: 3, flexDirection: 'row', alignItems: 'center' }}>
                    <Image 
                        source={{ uri: team.logo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(team.name)}&size=40` }} 
                        style={styles.listAvatar} 
                    />
                    <Text style={styles.listName} numberOfLines={1}>{team.name}</Text>
                </View>
                <Text style={styles.tdText}>{team.played}</Text>
                <Text style={styles.tdText}>{team.wins}</Text>
                <Text style={styles.tdText}>{team.draws}</Text>
                <Text style={styles.tdText}>{team.losses}</Text>
                <Text style={[styles.tdText, { color: diffColor }]}>{diffStr}</Text>
                {activeTab === 'quality' ? (
                    <Text style={[styles.tdText, styles.tdPoints]}>{team.points ?? 0}</Text>
                ) : (
                    <Text style={[styles.tdText, styles.tdPoints]}>{Number(team.fair_play_score).toFixed(1)}</Text>
                )}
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
                <Text style={styles.headerTitle}>Şehir Ligi</Text>
                <View style={{width: 24}} />
            </View>

            {/* SEKMELER (TABS) */}
            <View style={styles.tabContainer}>
                <TouchableOpacity 
                    style={[styles.tabButton, activeTab === 'quality' && styles.tabActiveQuality]}
                    onPress={() => setActiveTab('quality')}
                >
                    <Zap size={18} color={activeTab === 'quality' ? 'white' : Colors.secondary} style={{marginRight: 6}} />
                    <Text style={[styles.tabText, activeTab === 'quality' && {color: 'white'}]}>Puan Durumu</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                    style={[styles.tabButton, activeTab === 'fairplay' && styles.tabActiveFairplay]}
                    onPress={() => setActiveTab('fairplay')}
                >
                    <ShieldCheck size={18} color={activeTab === 'fairplay' ? 'white' : Colors.secondary} style={{marginRight: 6}} />
                    <Text style={[styles.tabText, activeTab === 'fairplay' && {color: 'white'}]}>Centilmenlik</Text>
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>
            ) : activeList.length === 0 ? (
                <View style={styles.center}>
                    <Trophy size={50} color="#ddd" style={{marginBottom: 10}} />
                    <Text style={styles.emptyText}>Henüz sıralamaya giren takım yok.</Text>
                    <Text style={styles.emptySubText}>Maç yapıp skorları tescil ettirdikçe sıralama oluşur.</Text>
                </View>
            ) : (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: 30}}>
                    {/* KÜRSÜ (İLK 3) */}
                    {renderPodium()}

                    {/* LİG TABLOSU (4. ve Sonrası) */}
                    {activeList.length > 3 && (
                        <View style={styles.tableContainer}>
                            {renderTableHeader()}
                            {activeList.map((team, index) => renderListItem(team, index))}
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
}

// Ufak İkon Bileşenleri
const CrownIcon = ({color}: {color: string}) => <View style={{marginBottom: -10, zIndex: 1}}><Medal size={30} color={color} fill={color} /></View>;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f6f8' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
    
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.primary, paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, elevation: 5 },
    backButton: { padding: 5 },
    headerTitle: { fontSize: 22, fontWeight: 'bold', color: Colors.white },

    tabContainer: { flexDirection: 'row', marginHorizontal: 20, marginTop: 20, backgroundColor: 'white', borderRadius: 15, elevation: 2, padding: 5 },
    tabButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 12 },
    tabActiveQuality: { backgroundColor: '#F59E0B' },
    tabActiveFairplay: { backgroundColor: Colors.success },
    tabText: { fontSize: 14, fontWeight: 'bold', color: Colors.secondary },

    emptyText: { fontSize: 18, fontWeight: 'bold', color: Colors.dark, textAlign: 'center' },
    emptySubText: { fontSize: 13, color: Colors.secondary, marginTop: 5, textAlign: 'center' },

    // KÜRSÜ STİLLERİ
    podiumContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', marginTop: 30, marginBottom: 20, paddingHorizontal: 10, height: 210 },
    podiumItem: { alignItems: 'center', width: '30%', marginHorizontal: 5 },
    avatarWrapper: { position: 'relative', marginBottom: 10 },
    podiumAvatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#eee', borderWidth: 2, borderColor: 'white' },
    rankBadge: { position: 'absolute', bottom: -5, alignSelf: 'center', width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'white' },
    rankBadgeText: { color: 'white', fontSize: 12, fontWeight: 'bold' },
    podiumName: { fontSize: 13, fontWeight: '600', color: Colors.dark, marginBottom: 5, textAlign: 'center' },
    podiumScoreBox: { backgroundColor: 'white', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 15, elevation: 2 },
    podiumScore: { fontSize: 13, fontWeight: 'bold' },

    // LİG TABLOSU STİLLERİ
    tableContainer: { backgroundColor: 'white', marginHorizontal: 15, borderRadius: 20, overflow: 'hidden', elevation: 2, marginTop: 5 },
    tableHeader: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        paddingVertical: 10, 
        paddingHorizontal: 12, 
        backgroundColor: Colors.primary,
    },
    thText: { 
        flex: 1, 
        fontSize: 11, 
        fontWeight: 'bold', 
        color: 'rgba(255,255,255,0.85)', 
        textAlign: 'center' 
    },
    thPoints: { color: 'white', fontSize: 12 },

    tableRow: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        paddingVertical: 10, 
        paddingHorizontal: 12, 
        borderBottomWidth: 1, 
        borderBottomColor: '#f0f0f0' 
    },
    tdText: { 
        flex: 1, 
        fontSize: 13, 
        color: Colors.dark, 
        textAlign: 'center', 
        fontWeight: '500' 
    },
    tdPoints: { fontWeight: 'bold', color: Colors.primary, fontSize: 14 },
    listAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#eee', marginRight: 8 },
    listName: { fontSize: 13, fontWeight: '600', color: Colors.dark, flex: 1 },
});