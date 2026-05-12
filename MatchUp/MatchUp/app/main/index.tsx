import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Image, Modal, Alert } from 'react-native';
import Colors from '../../src/constants/Colors';
import Sizing from '../../src/constants/Sizing';
import { Shield, PlusCircle, Search, Calendar, Users, Trophy, ChevronRight, Activity, Flame, MessageCircle, Bell, Check, X } from 'lucide-react-native';
import { getMyTeamAndRequests, getFeedEvents, getNotifications, respondToNotification } from '../../src/api/teamApi'; 
import { getAllTournaments } from '../../src/api/matchApi';
import { useAuth } from '../../src/context/AuthContext';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Kendi IP adresini yazdığından emin ol
const API_URL = 'http://192.168.1.106:5000/api'; 

export default function HomeScreen() {
    const { user } = useAuth();
    const router = useRouter();

    const [data, setData] = useState<any>(null);
    const [feedEvents, setFeedEvents] = useState<any[]>([]); 
    const [tournaments, setTournaments] = useState<any[]>([]);
    const [notifications, setNotifications] = useState<any[]>([]);
    
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    
    const [notifModalVisible, setNotifModalVisible] = useState(false);
    
    const [teamDetailsModalVisible, setTeamDetailsModalVisible] = useState(false);
    const [selectedTeam, setSelectedTeam] = useState<any>(null);

    const fetchData = async () => {
        try {
            const result = await getMyTeamAndRequests();
            setData(result || { team: null, members: [] });
            
            try {
                const feed = await getFeedEvents();
                setFeedEvents(feed || []);
            } catch (e) { setFeedEvents([]); }

            try {
                const tourns = await getAllTournaments();
                setTournaments(tourns || []);
            } catch (e) { setTournaments([]); }

            try {
                const notifs = await getNotifications();
                setNotifications(notifs || []);
            } catch (e) { setNotifications([]); }

        } catch (error) {
            console.error("Ana sayfa verileri çekilemedi", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleRespond = async (teamId: number, targetUserId: number, type: string, action: 'approve' | 'reject') => {
        try {
            const res = await respondToNotification(teamId, targetUserId, type, action);
            Alert.alert(action === 'approve' ? "Onaylandı" : "Reddedildi", res.message);
            
            // DİKKAT: String() kullanarak %100 eşleşme sağlıyoruz ve bildirimi siliyoruz
            setNotifications(prev => prev.filter(n => 
                !(String(n.team_id) === String(teamId) && 
                  String(n.target_user_id) === String(targetUserId) && 
                  n.type === type)
            ));
            
            if (notifications.length <= 1) {
                setNotifModalVisible(false);
            }

            fetchData();
        } catch (error: any) {
            Alert.alert("Hata", error.message);
        }
    };

    const handleViewTeamDetails = async (teamId: number) => {
        try {
            const token = await AsyncStorage.getItem('userToken');
            const response = await fetch(`${API_URL}/teams/${teamId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const json = await response.json();
            if (response.ok) {
                setSelectedTeam(json.team);
                setTeamDetailsModalVisible(true);
            } else {
                Alert.alert("Hata", "Takım detayları alınamadı.");
            }
        } catch (error) {
            Alert.alert("Hata", "Bir sorun oluştu.");
        }
    };

    const renderFeedIcon = (iconType: string) => {
        switch (iconType) {
            case 'trophy': return <Trophy size={20} color="#F59E0B" />;
            case 'transfer': return <Users size={20} color={Colors.primary} />;
            case 'motm': return <Flame size={20} color="#8B5CF6" />;
            default: return <Activity size={20} color={Colors.secondary} />;
        }
    };

    const timeAgo = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
        if (diffInSeconds < 60) return `${diffInSeconds} saniye önce`;
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} dakika önce`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} saat önce`;
        return `${Math.floor(diffInSeconds / 86400)} gün önce`;
    };

    return (
        <View style={{flex: 1}}>
            <ScrollView style={styles.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} />}>
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>Merhaba, {user?.fullName?.split(' ')[0]} 👋</Text>
                        <Text style={styles.subtitle}>Sahaya inmeye hazır mısın?</Text>
                    </View>
                    <View style={styles.headerIcons}>
                        <TouchableOpacity style={styles.bellIconContainer} onPress={() => setNotifModalVisible(true)}>
                            <Bell size={24} color={Colors.dark} />
                            {notifications.length > 0 && (
                                <View style={styles.badge}>
                                    <Text style={styles.badgeText}>{notifications.length}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => router.push('/main/profile' as any)}>
                            <Image source={{ uri: user?.avatarUrl || "https://models.readyplayer.me/64b5853a00959441295321e2.png?bodyType=halfbody" }} style={styles.avatar} />
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.teamStatusContainer}>
                    {data?.team ? (
                        <TouchableOpacity style={styles.myTeamCard} onPress={() => router.push('/main/teams' as any)}>
                            <View style={styles.teamCardHeader}>
                                <Shield size={30} color={Colors.primary} />
                                <View style={styles.teamCardTexts}>
                                    <Text style={styles.teamName}>{data.team.name}</Text>
                                    <Text style={styles.teamRole}>
                                        {data.team.captain_id === user?.id ? 'Kaptan' : 'Oyuncu'} 
                                        {` • ${data.members?.length || 0} Üye`}
                                    </Text>
                                </View>
                                <ChevronRight size={24} color={Colors.secondary} />
                            </View>
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity style={styles.noTeamCard} onPress={() => router.push('/main/teams' as any)}>
                            <View style={styles.iconCircle}><PlusCircle size={30} color={Colors.white} /></View>
                            <View style={{ flex: 1, marginLeft: 15 }}>
                                <Text style={styles.noTeamTitle}>Takımın Yok</Text>
                                <Text style={styles.noTeamSub}>Hemen bir takım kur veya gelen davetleri kontrol et.</Text>
                            </View>
                        </TouchableOpacity>
                    )}
                </View>

                <Text style={styles.sectionTitle}>Hızlı İşlemler</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickActionsContainer}>
                    <TouchableOpacity style={[styles.actionCard, { backgroundColor: Colors.primary }]} onPress={() => router.push('/main/schedule' as any)}>
                        <Calendar size={30} color={Colors.white} />
                        <Text style={styles.actionCardText}>Fikstür</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionCard, { backgroundColor: Colors.warning, marginLeft: 10 }]} onPress={() => router.push('/main/discover' as any)}>
                        <Search size={30} color={Colors.white} />
                        <Text style={styles.actionCardText}>Transfer Pazarı</Text>
                    </TouchableOpacity>
                    {data?.team && (
                        <TouchableOpacity style={[styles.actionCard, { backgroundColor: Colors.success, marginLeft: 10 }]} onPress={() => router.push('/main/team-chat' as any)}>
                            <MessageCircle size={30} color={Colors.white} />
                            <Text style={styles.actionCardText}>Soyunma Odası</Text>
                        </TouchableOpacity>
                    )}
                    {data?.team && (
                        <TouchableOpacity style={[styles.actionCard, { backgroundColor: '#0F172A', marginLeft: 10 }]} onPress={() => router.push({ pathname: '/main/lineup', params: { teamId: data.team.id } } as any)}>
                            <Users size={30} color={Colors.white} />
                            <Text style={styles.actionCardText}>Taktik Tahtası</Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity style={[styles.actionCard, { backgroundColor: '#F59E0B', marginLeft: 10, marginRight: 20 }]} onPress={() => router.push('/main/leaderboard' as any)}>
                        <Trophy size={30} color={Colors.white} />
                        <Text style={styles.actionCardText}>Şehir Ligi</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionCard, { backgroundColor: '#6366F1', marginLeft: 10, marginRight: 20 }]} onPress={() => router.push('/main/facilities' as any)}>
                        <Calendar size={30} color={Colors.white} />
                        <Text style={styles.actionCardText}>Halı Saha</Text>
                    </TouchableOpacity>
                </ScrollView>

                <Text style={styles.sectionTitle}>Aktif Turnuvalar</Text>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.tournamentsContainer}
                >
                    {tournaments.length === 0 ? (
                        <Text style={[styles.emptyFeedText, { marginLeft: Sizing.padding }]}>
                            Henüz turnuva yok
                        </Text>
                    ) : (
                        tournaments.map(tournament => (
                            <TouchableOpacity
                                key={tournament.id}
                                style={styles.tournamentCard}
                                onPress={() => router.push({ pathname: '/main/tournament-detail', params: { tournamentId: tournament.id } } as any)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.tournamentCardBadge}>
                                    <Trophy size={14} color={Colors.white} />
                                    <Text style={styles.tournamentCardBadgeText}>{tournament.status}</Text>
                                </View>
                                <Text style={styles.tournamentCardName} numberOfLines={2}>
                                    {tournament.name}
                                </Text>
                                <View style={styles.tournamentCardInfo}>
                                    <Calendar size={12} color={Colors.textSecondary} />
                                    <Text style={styles.tournamentCardDate}>{tournament.tournamentDate}</Text>
                                </View>
                                <View style={styles.tournamentCardInfo}>
                                    <Users size={12} color={Colors.textSecondary} />
                                    <Text style={styles.tournamentCardDate}>Max {tournament.maxTeams} takım</Text>
                                </View>
                                {tournament.entryFee > 0 && (
                                    <Text style={styles.tournamentCardFee}>₺{tournament.entryFee}</Text>
                                )}
                            </TouchableOpacity>
                        ))
                    )}
                </ScrollView>

                <View style={styles.feedHeaderRow}>
                    <Text style={styles.sectionTitle}>Şehirde Neler Oluyor?</Text>
                    <View style={styles.liveIndicator}>
                        <View style={styles.liveDot} />
                        <Text style={styles.liveText}>Canlı Akış</Text>
                    </View>
                </View>

                <View style={styles.feedContainer}>
                    {feedEvents.length === 0 ? (
                        <Text style={styles.emptyFeedText}>Henüz şehirde bir hareketlilik yok.</Text>
                    ) : (
                        feedEvents.map(event => (
                            <View key={event.id} style={styles.feedCard}>
                                <View style={styles.feedIconContainer}>
                                    {renderFeedIcon(event.icon_type)}
                                </View>
                                <View style={styles.feedContent}>
                                    <Text style={styles.feedTitle}>{event.title}</Text>
                                    <Text style={styles.feedDescription}>{event.description}</Text>
                                    <Text style={styles.feedTime}>{timeAgo(event.created_at)}</Text>
                                </View>
                            </View>
                        ))
                    )}
                </View>
            </ScrollView>

            <Modal animationType="slide" transparent={true} visible={notifModalVisible} onRequestClose={() => setNotifModalVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalView}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Bildirimler</Text>
                            <TouchableOpacity onPress={() => setNotifModalVisible(false)}><X size={24} color={Colors.dark} /></TouchableOpacity>
                        </View>
                        
                        {notifications.length === 0 ? (
                            <Text style={styles.emptyFeedText}>Şu an için yeni bir bildirim veya davet yok.</Text>
                        ) : (
                            <ScrollView showsVerticalScrollIndicator={false}>
                                {notifications.map((notif, index) => (
                                    <View key={index} style={styles.notifCard}>
                                        <Image source={{ uri: notif.avatar_url || "https://ui-avatars.com/api/?name=User" }} style={styles.notifAvatar} />
                                        
                                        <TouchableOpacity 
                                            style={styles.notifContent}
                                            onPress={() => {
                                                // DİKKAT: Kaptan kendi takımının detayına girmesin, oyuncu bilgisini görsün.
                                                if (notif.type === 'invite') {
                                                    handleViewTeamDetails(notif.team_id);
                                                } else {
                                                    Alert.alert("Oyuncu Bilgisi", `${notif.user_name} takımında oynamak istiyor. Kabul etmek için yandaki yeşil butona basabilirsin.`);
                                                }
                                            }}
                                        >
                                            <Text style={styles.notifTitle}>
                                                {notif.type === 'application' 
                                                    ? `${notif.user_name || 'Bir oyuncu'} takımına katılmak istiyor.` 
                                                    : `${notif.team_name || 'Bir takım'} seni takımına davet ediyor.`}
                                            </Text>
                                            <Text style={{fontSize: 11, color: Colors.primary, marginTop: 4, fontWeight: 'bold'}}>
                                                {notif.type === 'invite' ? 'Takımı İncele 🔍' : 'Detay 👀'}
                                            </Text>
                                        </TouchableOpacity>

                                        <View style={styles.notifActions}>
                                            <TouchableOpacity style={[styles.actionBtn, {backgroundColor: Colors.success}]} onPress={() => handleRespond(notif.team_id, notif.target_user_id, notif.type, 'approve')}>
                                                <Check size={16} color="white" />
                                            </TouchableOpacity>
                                            <TouchableOpacity style={[styles.actionBtn, {backgroundColor: Colors.danger}]} onPress={() => handleRespond(notif.team_id, notif.target_user_id, notif.type, 'reject')}>
                                                <X size={16} color="white" />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                ))}
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>

            <Modal animationType="fade" transparent={true} visible={teamDetailsModalVisible} onRequestClose={() => setTeamDetailsModalVisible(false)}>
                <View style={styles.modalOverlayCenter}>
                    <View style={styles.teamDetailsModalBox}>
                        {selectedTeam && (
                            <>
                                <View style={styles.tdHeader}>
                                    <Text style={styles.tdTitle}>Takım Profili</Text>
                                    <TouchableOpacity onPress={() => setTeamDetailsModalVisible(false)}><X size={24} color={Colors.dark}/></TouchableOpacity>
                                </View>
                                <View style={{alignItems: 'center', marginBottom: 20}}>
                                    <Image source={{ uri: selectedTeam.logo_url || "https://ui-avatars.com/api/?name=" + selectedTeam.name }} style={styles.tdLogo} />
                                    <Text style={styles.tdName}>{selectedTeam.name}</Text>
                                    <Text style={styles.tdCaptain}>Kaptan: {selectedTeam.captain_name || 'Gizli'}</Text>
                                </View>
                                
                                <View style={styles.tdStatsRow}>
                                    <View style={styles.tdStatBox}>
                                        <Text style={styles.tdStatVal}>{selectedTeam.wins}</Text>
                                        <Text style={styles.tdStatLabel}>Galibiyet</Text>
                                    </View>
                                    <View style={styles.tdStatBox}>
                                        <Text style={styles.tdStatVal}>{selectedTeam.losses}</Text>
                                        <Text style={styles.tdStatLabel}>Mağlubiyet</Text>
                                    </View>
                                    <View style={styles.tdStatBox}>
                                        <Text style={[styles.tdStatVal, {color: Colors.success}]}>{Number(selectedTeam.fair_play_score || 0).toFixed(1)}</Text>
                                        <Text style={styles.tdStatLabel}>Centilmenlik</Text>
                                    </View>
                                </View>
                            </>
                        )}
                    </View>
                </View>
            </Modal>

        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20, backgroundColor: 'white', borderBottomLeftRadius: 30, borderBottomRightRadius: 30, elevation: 3 },
    greeting: { fontSize: 24, fontWeight: 'bold', color: Colors.dark },
    subtitle: { fontSize: 14, color: Colors.secondary, marginTop: 4 },
    headerIcons: { flexDirection: 'row', alignItems: 'center' },
    
    bellIconContainer: { position: 'relative', marginRight: 15, padding: 5 },
    badge: { position: 'absolute', top: 0, right: 0, backgroundColor: Colors.danger, width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'white' },
    badgeText: { color: 'white', fontSize: 10, fontWeight: 'bold' },
    avatar: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: '#f0f0f0', borderWidth: 2, borderColor: Colors.primary },
    
    teamStatusContainer: { paddingHorizontal: 20, marginTop: 25 },
    myTeamCard: { backgroundColor: 'white', borderRadius: 20, padding: 20, elevation: 3 },
    teamCardHeader: { flexDirection: 'row', alignItems: 'center' },
    teamCardTexts: { flex: 1, marginLeft: 15 },
    teamName: { fontSize: 18, fontWeight: 'bold', color: Colors.dark },
    teamRole: { fontSize: 14, color: Colors.secondary, marginTop: 4 },
    
    noTeamCard: { backgroundColor: Colors.warning, borderRadius: 20, padding: 20, flexDirection: 'row', alignItems: 'center', elevation: 3 },
    iconCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center' },
    noTeamTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.white },
    noTeamSub: { fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 4 },

    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.dark, marginLeft: 20, marginTop: 25, marginBottom: 15 },
    quickActionsContainer: { paddingLeft: 20, paddingBottom: 10 },
    actionCard: { width: 110, height: 110, borderRadius: 20, padding: 15, justifyContent: 'center', alignItems: 'center', elevation: 3 },
    actionCardText: { color: 'white', fontWeight: 'bold', marginTop: 10, fontSize: 13, textAlign: 'center' },

    feedHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingRight: 20 },
    liveIndicator: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
    liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.danger, marginRight: 6 },
    liveText: { fontSize: 12, fontWeight: 'bold', color: Colors.danger },

    feedContainer: { paddingHorizontal: 20, paddingBottom: 40 },
    emptyFeedText: { textAlign: 'center', color: Colors.secondary, fontStyle: 'italic', marginTop: 20, marginBottom: 20 },
    feedCard: { flexDirection: 'row', backgroundColor: 'white', padding: 15, borderRadius: 15, marginBottom: 12, elevation: 2, alignItems: 'center' },
    feedIconContainer: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f4f6f8', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    feedContent: { flex: 1 },
    feedTitle: { fontSize: 15, fontWeight: 'bold', color: Colors.dark, marginBottom: 4 },
    feedDescription: { fontSize: 13, color: Colors.secondary, lineHeight: 18 },
    feedTime: { fontSize: 11, color: '#9CA3AF', marginTop: 6, fontWeight: '500' },

    modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalView: { backgroundColor: 'white', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 25, maxHeight: '80%', minHeight: '40%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.dark },
    
    notifCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f9f9f9', padding: 12, borderRadius: 15, marginBottom: 10, borderWidth: 1, borderColor: '#eee' },
    notifAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#ddd' },
    notifContent: { flex: 1, marginHorizontal: 12 },
    notifTitle: { fontSize: 13, fontWeight: '600', color: Colors.dark },
    notifActions: { flexDirection: 'row', gap: 8 },
    actionBtn: { padding: 8, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },

    modalOverlayCenter: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)' },
    teamDetailsModalBox: { backgroundColor: 'white', width: '85%', borderRadius: 25, padding: 25, elevation: 5 },
    tdHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    tdTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.dark },
    tdLogo: { width: 80, height: 80, borderRadius: 40, marginBottom: 10, borderWidth: 2, borderColor: Colors.primary },
    tdName: { fontSize: 20, fontWeight: 'bold', color: Colors.dark },
    tdCaptain: { fontSize: 14, color: Colors.secondary, marginTop: 5, fontStyle: 'italic' },
    tdStatsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, backgroundColor: '#f4f6f8', borderRadius: 15, padding: 15 },
    tdStatBox: { alignItems: 'center' },
    tdStatVal: { fontSize: 18, fontWeight: 'bold', color: Colors.dark },
    tdStatLabel: { fontSize: 11, color: Colors.secondary, marginTop: 4 },

    // Tournament Styles
    tournamentsContainer: { 
        paddingHorizontal: Sizing.padding, 
        marginBottom: 20, 
        paddingRight: 20 
    },
    tournamentCard: {
        backgroundColor: Colors.card,
        borderRadius: 12,
        padding: 12,
        marginRight: 12,
        minWidth: 160,
        borderWidth: 1,
        borderColor: Colors.border,
        justifyContent: 'space-between',
        height: 180,
    },
    tournamentCardBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: Colors.primary,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        alignSelf: 'flex-start',
        marginBottom: 8,
    },
    tournamentCardBadgeText: {
        fontSize: 11,
        fontWeight: '600',
        color: Colors.white,
    },
    tournamentCardName: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.text,
        marginBottom: 8,
        lineHeight: 18,
    },
    tournamentCardInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 4,
    },
    tournamentCardDate: {
        fontSize: 11,
        color: Colors.textSecondary,
        fontWeight: '500',
    },
    tournamentCardFee: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary,
        marginTop: 4,
    },
});