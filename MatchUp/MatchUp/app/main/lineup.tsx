import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert, Modal, ActivityIndicator, ScrollView } from 'react-native';
import Colors from '../../src/constants/Colors';
import { ArrowLeft, Save, Users, Target, Check, X } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { getTeamLineupData, updateTeamLineup } from '../../src/api/teamApi';

const FORMATIONS: Record<string, any[]> = {
    '2-3-1': [
        { id: 'GK', top: '88%', left: '50%', label: 'KL' },
        { id: 'DEF1', top: '70%', left: '30%', label: 'STP' },
        { id: 'DEF2', top: '70%', left: '70%', label: 'STP' },
        { id: 'MID1', top: '45%', left: '20%', label: 'SLO' },
        { id: 'MID2', top: '45%', left: '50%', label: 'MO' },
        { id: 'MID3', top: '45%', left: '80%', label: 'SGO' },
        { id: 'ATT1', top: '20%', left: '50%', label: 'SNT' },
    ],
    '3-2-1': [
        { id: 'GK', top: '88%', left: '50%', label: 'KL' },
        { id: 'DEF1', top: '70%', left: '20%', label: 'SLB' },
        { id: 'DEF2', top: '70%', left: '50%', label: 'STP' },
        { id: 'DEF3', top: '70%', left: '80%', label: 'SGB' },
        { id: 'MID1', top: '45%', left: '35%', label: 'MO' },
        { id: 'MID2', top: '45%', left: '65%', label: 'MO' },
        { id: 'ATT1', top: '20%', left: '50%', label: 'SNT' },
    ],
    '2-2-2': [
        { id: 'GK', top: '88%', left: '50%', label: 'KL' },
        { id: 'DEF1', top: '70%', left: '30%', label: 'STP' },
        { id: 'DEF2', top: '70%', left: '70%', label: 'STP' },
        { id: 'MID1', top: '45%', left: '30%', label: 'MO' },
        { id: 'MID2', top: '45%', left: '70%', label: 'MO' },
        { id: 'ATT1', top: '20%', left: '35%', label: 'SNT' },
        { id: 'ATT2', top: '20%', left: '65%', label: 'SNT' },
    ],
    '2-1-3': [
        { id: 'GK', top: '88%', left: '50%', label: 'KL' },
        { id: 'DEF1', top: '70%', left: '30%', label: 'STP' },
        { id: 'DEF2', top: '70%', left: '70%', label: 'STP' },
        { id: 'MID1', top: '45%', left: '50%', label: 'MDO' }, 
        { id: 'ATT1', top: '20%', left: '20%', label: 'SLK' }, 
        { id: 'ATT2', top: '20%', left: '80%', label: 'SGK' }, 
        { id: 'ATT3', top: '12%', left: '50%', label: 'SNT' }, 
    ]
};

export default function LineupScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const { teamId } = useLocalSearchParams();

    const [loading, setLoading] = useState(true);
    const [teamData, setTeamData] = useState<any>(null);
    const [members, setMembers] = useState<any[]>([]);
    
    const [selectedFormation, setSelectedFormation] = useState('2-3-1');
    const [lineup, setLineup] = useState<Record<string, any>>({}); 
    const [isCaptain, setIsCaptain] = useState(false);

    const [playerModalVisible, setPlayerModalVisible] = useState(false);
    const [activeSlot, setActiveSlot] = useState<string | null>(null);

    useEffect(() => {
        const fetchTeamData = async () => {
            if (!teamId) return;
            try {
                // YENİ GÜVENLİ API'Yİ KULLANIYORUZ
                const data = await getTeamLineupData(Number(teamId));
                setTeamData(data);
                
                // KAPTANLIK KONTROLÜ (String'e çevirerek %100 eşleşme sağlıyoruz)
                const userIsCaptain = String(data.captain_id) === String(user?.id);
                setIsCaptain(userIsCaptain);
                
                const safeMembers = data.members || []; 
                setMembers(safeMembers.filter((m: any) => m.status === 'approved' || String(m.id) === String(data.captain_id)));

                if (data.formation && FORMATIONS[data.formation]) {
                    setSelectedFormation(data.formation);
                }
                if (data.lineup) setLineup(data.lineup);
                
            } catch (error) {
                console.error(error);
                Alert.alert("Hata", "Takım verileri çekilemedi. Lütfen Backend'i yeniden başlattığınızdan emin olun.");
            } finally {
                setLoading(false);
            }
        };
        fetchTeamData();
    }, [teamId, user?.id]);

    const handleSaveLineup = async () => {
        try {
            await updateTeamLineup(Number(teamId), selectedFormation, lineup);
            Alert.alert("Harika!", "Yeni taktik ve diziliş başarıyla kaydedildi! 📋⚽");
        } catch (error: any) {
            Alert.alert("Hata", error.message || "Taktik kaydedilemedi.");
        }
    };

    const openPlayerSelect = (slotId: string) => {
        if (!isCaptain) return; 
        setActiveSlot(slotId);
        setPlayerModalVisible(true);
    };

    const assignPlayerToSlot = (player: any) => {
        if (!activeSlot) return;
        
        const newLineup = { ...lineup };
        Object.keys(newLineup).forEach(key => {
            if (newLineup[key]?.id === player.id) {
                delete newLineup[key];
            }
        });

        newLineup[activeSlot] = {
            id: player.id,
            name: player.full_name,
            avatar: player.avatar_url
        };

        setLineup(newLineup);
        setPlayerModalVisible(false);
        setActiveSlot(null);
    };

    const removePlayerFromSlot = () => {
        if (!activeSlot) return;
        const newLineup = { ...lineup };
        delete newLineup[activeSlot];
        setLineup(newLineup);
        setPlayerModalVisible(false);
        setActiveSlot(null);
    };

    if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;

    const currentSlots = FORMATIONS[selectedFormation];

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft size={24} color={Colors.white} />
                </TouchableOpacity>
                <View style={{flex: 1}}>
                    <Text style={styles.headerTitle}>Taktik Tahtası</Text>
                    <Text style={styles.headerSubtitle}>{teamData?.name}</Text>
                </View>
                {isCaptain && (
                    <TouchableOpacity style={styles.saveBtn} onPress={handleSaveLineup}>
                        <Save size={20} color={Colors.white} />
                    </TouchableOpacity>
                )}
            </View>

            <View style={styles.formationSelector}>
                {Object.keys(FORMATIONS).map(form => (
                    <TouchableOpacity 
                        key={form} 
                        style={[styles.formBtn, selectedFormation === form && styles.formBtnActive, !isCaptain && { opacity: 0.5 }]}
                        onPress={() => {
                            if (isCaptain) setSelectedFormation(form);
                        }}
                        disabled={!isCaptain}
                    >
                        <Text style={[styles.formBtnText, selectedFormation === form && {color: 'white'}]}>{form}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <View style={styles.pitchContainer}>
                <View style={styles.pitch}>
                    <View style={styles.centerLine} />
                    <View style={styles.centerCircle} />
                    <View style={styles.penaltyAreaTop} />
                    <View style={styles.penaltyAreaBottom} />

                    {currentSlots.map(slot => {
                        const assignedPlayer = lineup[slot.id];
                        return (
                            <TouchableOpacity 
                                key={slot.id}
                                style={[styles.playerSlot, { top: slot.top, left: slot.left }]}
                                onPress={() => openPlayerSelect(slot.id)}
                            >
                                <View style={styles.playerAvatarContainer}>
                                    {assignedPlayer ? (
                                        <Image source={{ uri: assignedPlayer.avatar || "https://models.readyplayer.me/64b5853a00959441295321e2.png?bodyType=halfbody" }} style={styles.playerAvatar} />
                                    ) : (
                                        <View style={styles.emptyAvatar}><Text style={styles.emptyAvatarText}>+</Text></View>
                                    )}
                                    <View style={styles.posBadge}><Text style={styles.posBadgeText}>{slot.label}</Text></View>
                                </View>
                                <Text style={styles.playerNameText} numberOfLines={1}>
                                    {assignedPlayer ? assignedPlayer.name.split(' ')[0] : 'Seç'}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>

            {!isCaptain && (
                <Text style={styles.infoText}>Sadece takım kaptanı dizilişi değiştirebilir.</Text>
            )}

            <Modal animationType="slide" transparent={true} visible={playerModalVisible} onRequestClose={() => setPlayerModalVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalView}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Oyuncu Ata</Text>
                            <TouchableOpacity onPress={() => setPlayerModalVisible(false)}><X size={24} color={Colors.dark} /></TouchableOpacity>
                        </View>
                        
                        <ScrollView>
                            <TouchableOpacity style={styles.removeBtn} onPress={removePlayerFromSlot}>
                                <Text style={styles.removeBtnText}>Bu Mevkiyi Boş Bırak</Text>
                            </TouchableOpacity>

                            {members.length === 0 ? (
                                <Text style={{textAlign: 'center', marginTop: 20, color: Colors.secondary}}>Takımda henüz onaylı oyuncu yok.</Text>
                            ) : (
                                members.map(member => {
                                    const isAlreadyInLineup = Object.values(lineup).some(p => p.id === member.id);
                                    return (
                                    <TouchableOpacity 
                                        key={member.id} 
                                        style={styles.memberCard}
                                        onPress={() => assignPlayerToSlot(member)}
                                    >
                                        <Image source={{ uri: member.avatar_url || "https://models.readyplayer.me/64b5853a00959441295321e2.png?bodyType=halfbody" }} style={styles.memberAvatar} />
                                        <View style={{flex: 1, marginLeft: 15}}>
                                            <Text style={styles.memberName}>{member.full_name}</Text>
                                            <Text style={styles.memberPos}>{member.position || 'Oyuncu'}</Text>
                                        </View>
                                        {isAlreadyInLineup && (
                                            <View style={styles.inLineupBadge}><Text style={styles.inLineupText}>Tahtada</Text></View>
                                        )}
                                    </TouchableOpacity>
                                    );
                                })
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#1a1a1a' }, 
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    
    header: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primary, paddingTop: 50, paddingBottom: 15, paddingHorizontal: 20 },
    backButton: { marginRight: 15 },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.white },
    headerSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
    saveBtn: { backgroundColor: Colors.success, padding: 10, borderRadius: 12 },

    formationSelector: { flexDirection: 'row', justifyContent: 'center', backgroundColor: '#2a2a2a', paddingVertical: 15, gap: 10 },
    formBtn: { backgroundColor: '#444', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20 },
    formBtnActive: { backgroundColor: Colors.warning },
    formBtnText: { color: '#ccc', fontWeight: 'bold' },

    infoText: { color: 'white', textAlign: 'center', marginTop: 10, fontStyle: 'italic', opacity: 0.6 },

    pitchContainer: { flex: 1, padding: 15, alignItems: 'center', justifyContent: 'center' },
    pitch: { 
        width: '100%', 
        maxWidth: 350, 
        aspectRatio: 0.65, 
        backgroundColor: '#16a34a', 
        borderWidth: 3, 
        borderColor: 'white', 
        position: 'relative',
        borderRadius: 5
    },
    centerLine: { position: 'absolute', top: '50%', width: '100%', height: 3, backgroundColor: 'white' },
    centerCircle: { position: 'absolute', top: '50%', left: '50%', width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: 'white', marginTop: -40, marginLeft: -40 },
    penaltyAreaTop: { position: 'absolute', top: 0, left: '25%', width: '50%', height: '15%', borderWidth: 3, borderColor: 'white', borderTopWidth: 0 },
    penaltyAreaBottom: { position: 'absolute', bottom: 0, left: '25%', width: '50%', height: '15%', borderWidth: 3, borderColor: 'white', borderBottomWidth: 0 },

    playerSlot: { 
        position: 'absolute', 
        alignItems: 'center', 
        justifyContent: 'center',
        marginLeft: -25, 
        marginTop: -30,  
        width: 50,
        zIndex: 10
    },
    playerAvatarContainer: { position: 'relative' },
    playerAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: 'white', backgroundColor: '#ddd' },
    emptyAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
    emptyAvatarText: { color: 'white', fontSize: 20, fontWeight: 'bold' },
    posBadge: { position: 'absolute', bottom: -5, alignSelf: 'center', backgroundColor: Colors.dark, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, borderWidth: 1, borderColor: 'white' },
    posBadgeText: { color: 'white', fontSize: 9, fontWeight: 'bold' },
    playerNameText: { color: 'white', fontSize: 11, fontWeight: 'bold', marginTop: 8, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 5, borderRadius: 5, overflow: 'hidden' },

    modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
    modalView: { backgroundColor: 'white', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 25, maxHeight: '80%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: Colors.dark },
    
    removeBtn: { backgroundColor: '#fee2e2', padding: 15, borderRadius: 12, alignItems: 'center', marginBottom: 15 },
    removeBtnText: { color: Colors.danger, fontWeight: 'bold' },

    memberCard: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: '#f9f9f9', borderRadius: 15, marginBottom: 10, borderWidth: 1, borderColor: '#eee' },
    memberAvatar: { width: 50, height: 50, borderRadius: 25 },
    memberName: { fontSize: 16, fontWeight: 'bold', color: Colors.dark },
    memberPos: { fontSize: 12, color: Colors.secondary, marginTop: 2 },
    inLineupBadge: { backgroundColor: '#d1fae5', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
    inLineupText: { color: Colors.success, fontSize: 11, fontWeight: 'bold' }
});