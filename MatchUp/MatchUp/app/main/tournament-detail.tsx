import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Modal, TextInput, StyleSheet } from 'react-native';
import { ChevronRight, Calendar, Clock, Users, Trophy, Edit2, Save } from 'lucide-react-native';
import Colors from '../../src/constants/Colors';
import Sizing from '../../src/constants/Sizing';
import { getTournamentDetails, getTournamentMatches, recordTournamentMatchScore } from '../../src/api/matchApi';
import { useLocalSearchParams } from 'expo-router';

interface Match {
    id: number;
    round: number;
    matchNumber: number;
    homeTeam: any;
    awayTeam: any;
    scoreHome: number | null;
    scoreAway: number | null;
    status: string;
}

interface Bracket {
    [round: number]: Match[];
}

export default function TournamentDetailScreen() {
    const { tournamentId } = useLocalSearchParams();
    const [tournament, setTournament] = useState<any>(null);
    const [matches, setMatches] = useState<any[]>([]);
    const [bracket, setBracket] = useState<Bracket>({});
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'bracket' | 'matches'>('bracket');
    
    // Score modal
    const [showScoreModal, setShowScoreModal] = useState(false);
    const [selectedMatch, setSelectedMatch] = useState<any>(null);
    const [scoreHome, setScoreHome] = useState('0');
    const [scoreAway, setScoreAway] = useState('0');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            if (!tournamentId) return;
            
            const [tournamentData, matchesData] = await Promise.all([
                getTournamentDetails(Number(tournamentId)),
                getTournamentMatches(Number(tournamentId))
            ]);
            
            setTournament(tournamentData);
            setMatches(matchesData || []);
            
            // Organize matches by round
            const bracketData: Bracket = {};
            matchesData?.forEach((match: any) => {
                if (!bracketData[match.round]) {
                    bracketData[match.round] = [];
                }
                bracketData[match.round].push(match);
            });
            setBracket(bracketData);
        } catch (error: any) {
            Alert.alert('Hata', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleScoreSubmit = async () => {
        try {
            if (!tournamentId || !selectedMatch) return;
            
            await recordTournamentMatchScore(
                Number(tournamentId),
                selectedMatch.id,
                parseInt(scoreHome),
                parseInt(scoreAway)
            );
            
            setShowScoreModal(false);
            setSelectedMatch(null);
            setScoreHome('0');
            setScoreAway('0');
            await loadData();
            Alert.alert('Başarılı', 'Skor kaydedildi');
        } catch (error: any) {
            Alert.alert('Hata', error.message);
        }
    };

    const openScoreModal = (match: any) => {
        setSelectedMatch(match);
        setScoreHome(String(match.scoreHome || 0));
        setScoreAway(String(match.scoreAway || 0));
        setShowScoreModal(true);
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    if (!tournament) {
        return (
            <View style={styles.container}>
                <Text style={styles.noDataText}>Turnuva bulunamadı</Text>
            </View>
        );
    }

    const rounds = Object.keys(bracket)
        .map(Number)
        .sort((a, b) => a - b);

    return (
        <View style={styles.container}>
            {/* Tournament Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.title}>{tournament.name}</Text>
                    <View style={styles.headerInfo}>
                        <View style={styles.infoItem}>
                            <Calendar size={14} color={Colors.primary} />
                            <Text style={styles.infoText}>{tournament.tournamentDate}</Text>
                        </View>
                        <View style={styles.infoItem}>
                            <Clock size={14} color={Colors.primary} />
                            <Text style={styles.infoText}>{tournament.startTime}</Text>
                        </View>
                    </View>
                    {tournament.description && (
                        <Text style={styles.description}>{tournament.description}</Text>
                    )}
                </View>
                <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>{tournament.status}</Text>
                </View>
            </View>

            {/* Stats */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.statsContainer}
            >
                <View style={styles.statCard}>
                    <Users size={18} color={Colors.primary} />
                    <Text style={styles.statValue}>{matches.length}</Text>
                    <Text style={styles.statLabel}>Maç</Text>
                </View>
                <View style={styles.statCard}>
                    <Trophy size={18} color={Colors.primary} />
                    <Text style={styles.statValue}>{tournament.maxTeams}</Text>
                    <Text style={styles.statLabel}>Maks Takım</Text>
                </View>
                {tournament.entryFee > 0 && (
                    <View style={styles.statCard}>
                        <Text style={styles.statValue}>₺{tournament.entryFee}</Text>
                        <Text style={styles.statLabel}>Kayıt Ücreti</Text>
                    </View>
                )}
                {tournament.prizePool > 0 && (
                    <View style={styles.statCard}>
                        <Text style={styles.statValue}>₺{tournament.prizePool}</Text>
                        <Text style={styles.statLabel}>Ödül</Text>
                    </View>
                )}
            </ScrollView>

            {/* View Mode Toggle */}
            <View style={styles.viewToggle}>
                <TouchableOpacity
                    style={[styles.toggleButton, viewMode === 'bracket' && styles.activeToggle]}
                    onPress={() => setViewMode('bracket')}
                >
                    <Text style={[styles.toggleText, viewMode === 'bracket' && styles.activeToggleText]}>
                        Bracket
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.toggleButton, viewMode === 'matches' && styles.activeToggle]}
                    onPress={() => setViewMode('matches')}
                >
                    <Text style={[styles.toggleText, viewMode === 'matches' && styles.activeToggleText]}>
                        Maçlar
                    </Text>
                </TouchableOpacity>
            </View>

            <ScrollView
                style={styles.content}
                showsVerticalScrollIndicator={false}
                scrollEventThrottle={16}
            >
                {viewMode === 'bracket' ? (
                    // BRACKET VIEW
                    <View>
                        {rounds.length === 0 ? (
                            <Text style={styles.noDataText}>Bracket henüz oluşturulmadı</Text>
                        ) : (
                            <View style={styles.bracketContainer}>
                                {rounds.map((round) => (
                                    <View key={round} style={styles.roundSection}>
                                        <Text style={styles.roundTitle}>
                                            {getRoundName(round, rounds.length)}
                                        </Text>
                                        <View style={styles.matchesColumn}>
                                            {bracket[round]?.map((match: any) => (
                                                <TouchableOpacity
                                                    key={match.id}
                                                    style={styles.bracketMatch}
                                                    onPress={() => openScoreModal(match)}
                                                    activeOpacity={0.7}
                                                >
                                                    {/* Home Team */}
                                                    <View style={styles.teamRow}>
                                                        <Text style={styles.teamName} numberOfLines={1}>
                                                            {match.homeTeam?.name || 'TBD'}
                                                        </Text>
                                                        <Text style={[
                                                            styles.score,
                                                            match.scoreHome !== null && 
                                                            match.scoreHome > match.scoreAway && 
                                                            styles.winnerScore
                                                        ]}>
                                                            {match.scoreHome !== null ? match.scoreHome : '-'}
                                                        </Text>
                                                    </View>
                                                    
                                                    {/* Divider */}
                                                    <View style={styles.matchDivider} />
                                                    
                                                    {/* Away Team */}
                                                    <View style={styles.teamRow}>
                                                        <Text style={styles.teamName} numberOfLines={1}>
                                                            {match.awayTeam?.name || 'TBD'}
                                                        </Text>
                                                        <Text style={[
                                                            styles.score,
                                                            match.scoreAway !== null && 
                                                            match.scoreAway > match.scoreHome && 
                                                            styles.winnerScore
                                                        ]}>
                                                            {match.scoreAway !== null ? match.scoreAway : '-'}
                                                        </Text>
                                                    </View>

                                                    {/* Edit Icon */}
                                                    {match.status !== 'completed' && (
                                                        <View style={styles.editIcon}>
                                                            <Edit2 size={14} color={Colors.primary} />
                                                        </View>
                                                    )}
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>
                ) : (
                    // MATCHES LIST VIEW
                    <View>
                        {matches.length === 0 ? (
                            <Text style={styles.noDataText}>Maç bulunamadı</Text>
                        ) : (
                            matches.map((match: any) => (
                                <View key={match.id} style={styles.matchCard}>
                                    <View style={styles.matchCardHeader}>
                                        <Text style={styles.roundBadge}>Round {match.round}</Text>
                                        <Text style={[
                                            styles.matchStatus,
                                            match.status === 'completed' && styles.completedStatus
                                        ]}>
                                            {match.status === 'completed' ? 'Tamamlandı' : 'Devam Ediyor'}
                                        </Text>
                                    </View>

                                    <View style={styles.matchCardTeams}>
                                        <View style={styles.matchTeam}>
                                            <Text style={styles.matchTeamName}>
                                                {match.homeTeam?.name || 'TBD'}
                                            </Text>
                                            <Text style={styles.matchScore}>
                                                {match.scoreHome !== null ? match.scoreHome : '-'}
                                            </Text>
                                        </View>
                                        <Text style={styles.vs}>VS</Text>
                                        <View style={styles.matchTeam}>
                                            <Text style={styles.matchTeamName}>
                                                {match.awayTeam?.name || 'TBD'}
                                            </Text>
                                            <Text style={styles.matchScore}>
                                                {match.scoreAway !== null ? match.scoreAway : '-'}
                                            </Text>
                                        </View>
                                    </View>

                                    {match.status !== 'completed' && (
                                        <TouchableOpacity
                                            style={styles.scoreButton}
                                            onPress={() => openScoreModal(match)}
                                        >
                                            <Edit2 size={16} color={Colors.white} />
                                            <Text style={styles.scoreButtonText}>Skor Gir</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            ))
                        )}
                    </View>
                )}
            </ScrollView>

            {/* Score Modal */}
            <Modal visible={showScoreModal} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Skor Gir</Text>
                        
                        <View style={styles.scoreInputContainer}>
                            {/* Home Team */}
                            <View style={styles.teamScoreInput}>
                                <Text style={styles.modalTeamName}>
                                    {selectedMatch?.homeTeam?.name || 'Takım 1'}
                                </Text>
                                <TextInput
                                    style={styles.scoreInput}
                                    placeholder="0"
                                    value={scoreHome}
                                    onChangeText={setScoreHome}
                                    keyboardType="numeric"
                                    maxLength={2}
                                    textAlign="center"
                                />
                            </View>

                            {/* VS */}
                            <Text style={styles.vsText}>VS</Text>

                            {/* Away Team */}
                            <View style={styles.teamScoreInput}>
                                <Text style={styles.modalTeamName}>
                                    {selectedMatch?.awayTeam?.name || 'Takım 2'}
                                </Text>
                                <TextInput
                                    style={styles.scoreInput}
                                    placeholder="0"
                                    value={scoreAway}
                                    onChangeText={setScoreAway}
                                    keyboardType="numeric"
                                    maxLength={2}
                                    textAlign="center"
                                />
                            </View>
                        </View>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.button}
                                onPress={handleScoreSubmit}
                            >
                                <Save size={18} color={Colors.white} />
                                <Text style={styles.buttonText}>Kaydet</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.button, styles.cancelButton]}
                                onPress={() => setShowScoreModal(false)}
                            >
                                <Text style={styles.cancelButtonText}>İptal</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

function getRoundName(round: number, totalRounds: number): string {
    const roundNumber = totalRounds - round + 1;
    if (roundNumber === 1) return 'Final';
    if (roundNumber === 2) return 'Semi Final';
    if (roundNumber === 3) return 'Quarter Final';
    return `Round ${roundNumber}`;
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        backgroundColor: Colors.card,
        paddingHorizontal: Sizing.padding,
        paddingVertical: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 8,
    },
    headerInfo: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 8,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    infoText: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    description: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontStyle: 'italic',
        marginTop: 4,
    },
    statusBadge: {
        backgroundColor: Colors.primary,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
        marginTop: 4,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.white,
    },
    statsContainer: {
        paddingHorizontal: Sizing.padding,
        paddingVertical: 12,
        gap: 10,
    },
    statCard: {
        backgroundColor: Colors.card,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 10,
        alignItems: 'center',
        gap: 6,
        borderWidth: 1,
        borderColor: Colors.border,
        minWidth: 100,
    },
    statValue: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    statLabel: {
        fontSize: 11,
        color: Colors.textSecondary,
    },
    viewToggle: {
        flexDirection: 'row',
        paddingHorizontal: Sizing.padding,
        paddingVertical: 12,
        gap: 10,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    toggleButton: {
        flex: 1,
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 8,
        backgroundColor: Colors.card,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    activeToggle: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    toggleText: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    activeToggleText: {
        color: Colors.white,
    },
    content: {
        flex: 1,
        padding: Sizing.padding,
    },
    bracketContainer: {
        flexDirection: 'row',
        gap: 16,
        paddingBottom: 20,
    },
    roundSection: {
        minWidth: 140,
    },
    roundTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.textSecondary,
        marginBottom: 12,
        textAlign: 'center',
        textTransform: 'uppercase',
    },
    matchesColumn: {
        gap: 12,
    },
    bracketMatch: {
        backgroundColor: Colors.card,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.border,
        overflow: 'hidden',
    },
    teamRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 8,
    },
    teamName: {
        flex: 1,
        fontSize: 12,
        fontWeight: '500',
        color: Colors.text,
    },
    score: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.textSecondary,
        minWidth: 20,
        textAlign: 'right',
    },
    winnerScore: {
        color: Colors.primary,
    },
    matchDivider: {
        height: 1,
        backgroundColor: Colors.border,
    },
    editIcon: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: Colors.background,
        padding: 4,
        borderRadius: 4,
    },
    matchCard: {
        backgroundColor: Colors.card,
        borderRadius: 12,
        padding: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    matchCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    roundBadge: {
        fontSize: 11,
        fontWeight: '600',
        color: Colors.primary,
        backgroundColor: Colors.background,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    matchStatus: {
        fontSize: 11,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    completedStatus: {
        color: Colors.primary,
    },
    matchCardTeams: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
        gap: 8,
    },
    matchTeam: {
        flex: 1,
        alignItems: 'center',
    },
    matchTeamName: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 6,
    },
    matchScore: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.primary,
    },
    vs: {
        fontSize: 11,
        fontWeight: '600',
        color: Colors.textSecondary,
        paddingHorizontal: 8,
    },
    scoreButton: {
        flexDirection: 'row',
        backgroundColor: Colors.primary,
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    scoreButtonText: {
        color: Colors.white,
        fontWeight: '600',
        fontSize: 13,
    },
    noDataText: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginVertical: 32,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.card,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        padding: Sizing.padding,
        paddingBottom: 40,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.text,
        marginBottom: 24,
        textAlign: 'center',
    },
    scoreInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 32,
    },
    teamScoreInput: {
        flex: 1,
        alignItems: 'center',
    },
    modalTeamName: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.text,
        marginBottom: 12,
        textAlign: 'center',
    },
    scoreInput: {
        backgroundColor: Colors.background,
        borderWidth: 2,
        borderColor: Colors.primary,
        borderRadius: 10,
        width: 70,
        height: 70,
        fontSize: 32,
        fontWeight: 'bold',
        color: Colors.primary,
    },
    vsText: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.textSecondary,
        marginHorizontal: 16,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    button: {
        flex: 1,
        backgroundColor: Colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 8,
        gap: 6,
    },
    buttonText: {
        color: Colors.white,
        fontWeight: '600',
        fontSize: 14,
    },
    cancelButton: {
        backgroundColor: Colors.textSecondary,
    },
    cancelButtonText: {
        color: Colors.white,
        fontWeight: '600',
        fontSize: 14,
    },
});
