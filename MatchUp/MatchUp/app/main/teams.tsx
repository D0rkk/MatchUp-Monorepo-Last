import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, RefreshControl, Modal, TextInput, Alert, ActivityIndicator, FlatList, ScrollView } from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import { PlusCircle, X, Trophy, User, Search } from 'lucide-react-native';
// YENİ VE DOĞRU FONKSİYON
import { getTeams, createTeam, getTeamDetails, applyToTeam } from '../../src/api/teamApi';
import { useAuth } from '../../src/context/AuthContext';

const TeamsScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const styles = createStyles(colors, isDark);
  const { user } = useAuth(); 
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamLevel, setNewTeamLevel] = useState('Amatör');

  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<any>(null);
  const [teamHistory, setTeamHistory] = useState<any[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchTeams = async (search: string = '') => {
      try {
          const data = await getTeams(search);
          setTeams(data);
      } catch (error) {
          console.error(error);
      } finally {
          setLoading(false);
          setRefreshing(false);
      }
  };

  useEffect(() => { fetchTeams(); }, []);

  useEffect(() => {
      const delayDebounceFn = setTimeout(() => {
          setLoading(true);
          fetchTeams(searchText);
      }, 500);
      return () => clearTimeout(delayDebounceFn);
  }, [searchText]);

  const handleCreateTeam = async () => {
      if (!newTeamName) return Alert.alert("Hata", "Takım adı giriniz.");
      try {
          await createTeam({ name: newTeamName, level: newTeamLevel });
          Alert.alert("Başarılı", "Takımınız kuruldu!");
          setCreateModalVisible(false);
          setNewTeamName('');
          fetchTeams();
      } catch (error: any) { Alert.alert("Hata", error.message); }
  };

  const openTeamDetail = async (teamId: number) => {
      setDetailModalVisible(true);
      setDetailLoading(true);
      try {
          const data = await getTeamDetails(teamId);
          setSelectedTeam(data.team);
          setTeamHistory(data.history);
      } catch (error) {
          Alert.alert("Hata", "Detaylar alınamadı.");
          setDetailModalVisible(false);
      } finally { setDetailLoading(false); }
  };

  // --- KUSURSUZ TAKIMA KATILMA İSTEĞİ ---
  const handleJoinTeam = async () => {
      if (!selectedTeam) return;
      try {
          await applyToTeam(selectedTeam.id);
          Alert.alert("Başarılı", "Başvurunuz takım kaptanına iletildi! Kaptan ana sayfasındaki bildirim zilinden onaylayabilir. 🔔");
          setDetailModalVisible(false); 
      } catch (error: any) {
          Alert.alert("Hata", error.message || "İstek gönderilemedi.");
      }
  };

  const TableHeader = () => (
      <View style={styles.tableHeader}>
          <Text style={[styles.headerText, { width: 30, textAlign: 'center' }]}>#</Text>
          <Text style={[styles.headerText, { flex: 1, textAlign: 'left', paddingLeft: 5 }]}>Takım</Text>
          <Text style={[styles.headerText, { width: 30 }]}>O</Text>
          <Text style={[styles.headerText, { width: 25 }]}>G</Text>
          <Text style={[styles.headerText, { width: 25 }]}>B</Text>
          <Text style={[styles.headerText, { width: 25 }]}>M</Text>
          <Text style={[styles.headerText, { width: 30 }]}>AV</Text>
          <Text style={[styles.headerText, { width: 35, fontWeight: 'bold' }]}>P</Text>
      </View>
  );

  const renderTeamRow = ({ item, index }: { item: any, index: number }) => {
      let rankStyle = styles.rankNormal;
      if (index === 0) rankStyle = styles.rankFirst;
      else if (index === 1) rankStyle = styles.rankSecond;
      else if (index === 2) rankStyle = styles.rankThird;
      
      const average = (item.goals_for || 0) - (item.goals_against || 0);

      return (
          <TouchableOpacity style={[styles.tableRow, index % 2 === 0 && styles.tableRowAlt]} onPress={() => openTeamDetail(item.id)}>
              <View style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={[styles.rankBadge, rankStyle]}><Text style={[styles.rowText, { color: index < 3 ? 'white' : colors.dark, fontWeight: 'bold' }]}>{index + 1}</Text></View>
              </View>
              <View style={{ flex: 1, paddingLeft: 5 }}>
                  <Text style={[styles.rowText, { fontWeight: '600', textAlign: 'left' }]} numberOfLines={1}>{item.name}</Text>
                  <Text style={{ fontSize: 10, color: colors.secondary }}>{item.level}</Text>
              </View>
              <Text style={[styles.rowText, { width: 30 }]}>{item.played || 0}</Text>
              <Text style={[styles.rowText, { width: 25 }]}>{item.wins || 0}</Text>
              <Text style={[styles.rowText, { width: 25 }]}>{item.draws || 0}</Text>
              <Text style={[styles.rowText, { width: 25 }]}>{item.losses || 0}</Text>
              <Text style={[styles.rowText, { width: 30, color: average > 0 ? colors.success : (average < 0 ? colors.danger : colors.dark) }]}>
                  {average > 0 ? `+${average}` : average}
              </Text>
              <Text style={[styles.rowText, { width: 35, fontWeight: 'bold', fontSize: 16, color: colors.primary }]}>{item.rank || 0}</Text>
          </TouchableOpacity>
      );
  };

  return (
    <View style={styles.container}>
        <View style={styles.header}>
            <View>
                <Text style={styles.headerTitle}>Lig Puan Durumu</Text>
                <Text style={styles.headerSubtitle}>Balıkesir Amatör Ligi</Text>
            </View>
            <TouchableOpacity style={styles.createButton} onPress={() => setCreateModalVisible(true)}>
                <PlusCircle size={20} color={colors.white} style={{ marginRight: 5 }} />
                <Text style={styles.createButtonText}>Takım Kur</Text>
            </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
            <Search size={20} color={colors.secondary} style={styles.searchIcon} />
            <TextInput style={styles.searchInput} placeholder="Takım ara..." placeholderTextColor={colors.secondary} value={searchText} onChangeText={setSearchText} />
            {searchText.length > 0 && (<TouchableOpacity onPress={() => setSearchText('')}><X size={20} color={colors.secondary} /></TouchableOpacity>)}
        </View>

        {loading ? ( <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 50 }} /> ) : (
            <View style={styles.tableContainer}>
                <TableHeader />
                <FlatList data={teams} renderItem={renderTeamRow} keyExtractor={(item) => item.id.toString()}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchTeams(); }} />}
                    ListEmptyComponent={<Text style={styles.emptyText}>{searchText ? "Takım bulunamadı." : "Henüz takım yok."}</Text>}
                    contentContainerStyle={{ paddingBottom: 20 }}
                />
            </View>
        )}

        <Modal animationType="slide" transparent={true} visible={createModalVisible} onRequestClose={() => setCreateModalVisible(false)}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalView}>
                    <View style={styles.modalHeader}><Text style={styles.modalTitle}>Takımını Kur</Text><TouchableOpacity onPress={() => setCreateModalVisible(false)}><X size={24} color={colors.dark} /></TouchableOpacity></View>
                    <TextInput style={styles.input} placeholder="Takım Adı" value={newTeamName} onChangeText={setNewTeamName}/>
                    <Text style={styles.label}>Seviye Seçiniz:</Text>
                    <View style={styles.levelSelector}>
                        {['Amatör', 'Yarı-Pro', 'Profesyonel'].map(level => (
                            <TouchableOpacity key={level} style={[styles.levelButton, newTeamLevel === level && styles.levelButtonActive]} onPress={() => setNewTeamLevel(level)}>
                                <Text style={[styles.levelText, newTeamLevel === level && styles.levelTextActive]}>{level}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                    <TouchableOpacity style={styles.saveButton} onPress={handleCreateTeam}><Text style={styles.saveButtonText}>Lige Katıl</Text></TouchableOpacity>
                </View>
            </View>
        </Modal>

        <Modal animationType="fade" transparent={true} visible={detailModalVisible} onRequestClose={() => setDetailModalVisible(false)}>
            <View style={styles.modalOverlay}>
                <View style={[styles.modalView, { height: '80%' }]}>
                    <View style={styles.modalHeader}><Text style={styles.modalTitle}>Takım Detayı</Text><TouchableOpacity onPress={() => setDetailModalVisible(false)}><X size={24} color={colors.dark} /></TouchableOpacity></View>
                    {detailLoading ? <ActivityIndicator color={colors.primary} size="large" style={{marginTop: 50}} /> : selectedTeam && (
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <View style={styles.detailHeader}>
                                <Trophy size={40} color={colors.primary} />
                                <Text style={styles.detailName}>{selectedTeam.name}</Text>
                                <Text style={styles.detailLevel}>{selectedTeam.level} Lig</Text>
                            </View>
                            <View style={styles.captainCard}>
                                <User size={20} color={colors.secondary} />
                                <Text style={styles.captainText}>Kaptan: <Text style={{fontWeight:'bold'}}>{selectedTeam.captain_name}</Text></Text>
                            </View>

                            <Text style={styles.historyTitle}>Genel İstatistikler</Text>
                            <View style={styles.statsRow}>
                                <View style={styles.statBox}><Text style={styles.statNum}>{selectedTeam.played}</Text><Text style={styles.statTitle}>Maç</Text></View>
                                <View style={styles.statBox}><Text style={[styles.statNum, {color: colors.success}]}>{selectedTeam.wins}</Text><Text style={styles.statTitle}>G</Text></View>
                                <View style={styles.statBox}><Text style={[styles.statNum, {color: colors.secondary}]}>{selectedTeam.draws}</Text><Text style={styles.statTitle}>B</Text></View>
                                <View style={styles.statBox}><Text style={[styles.statNum, {color: colors.danger}]}>{selectedTeam.losses}</Text><Text style={styles.statTitle}>M</Text></View>
                                <View style={styles.statBox}><Text style={[styles.statNum, {color: colors.primary}]}>{selectedTeam.rank}</Text><Text style={styles.statTitle}>Puan</Text></View>
                            </View>

                            {selectedTeam.captain_id !== user?.id && (
                                <TouchableOpacity style={[styles.saveButton, { marginTop: 15, marginBottom: 15, backgroundColor: colors.primary }]} onPress={handleJoinTeam}>
                                    <Text style={styles.saveButtonText}>Bu Takıma Katıl İstek Gönder</Text>
                                </TouchableOpacity>
                            )}

                            <Text style={[styles.historyTitle, {marginTop: 15}]}>Son Maçlar</Text>
                            {teamHistory.length === 0 ? ( <Text style={styles.noHistory}>Henüz oynanmış maç yok.</Text> ) : (
                                teamHistory.map((match, idx) => (
                                    <View key={idx} style={styles.historyCard}>
                                        <View style={styles.historyTeam}><Text style={[styles.hTeamName, match.home_team === selectedTeam.name && {fontWeight:'bold'}]}>{match.home_team}</Text></View>
                                        <View style={styles.historyScore}><Text style={styles.scoreText}>{match.score_home} - {match.score_away}</Text><Text style={styles.historyDate}>{new Date(match.date).toLocaleDateString('tr-TR', {day:'numeric', month:'short'})}</Text></View>
                                        <View style={styles.historyTeam}><Text style={[styles.hTeamName, match.away_team === selectedTeam.name && {fontWeight:'bold'}]}>{match.away_team}</Text></View>
                                    </View>
                                ))
                            )}
                        </ScrollView>
                    )}
                </View>
            </View>
        </Modal>
    </View>
  );
};

const createStyles = (colors: any, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: 50 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 15 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: colors.dark },
  headerSubtitle: { fontSize: 14, color: colors.secondary },
  createButton: { flexDirection: 'row', backgroundColor: colors.primary, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, alignItems: 'center' },
  createButtonText: { color: colors.white, fontWeight: '600', fontSize: 14 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, marginHorizontal: 20, marginBottom: 15, paddingHorizontal: 15, borderRadius: 15, height: 45, elevation: 2 },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 16, color: colors.dark },
  tableContainer: { flex: 1, backgroundColor: colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, elevation: 5, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f8f9fa', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
  headerText: { fontSize: 12, color: colors.secondary, fontWeight: '600', textAlign: 'center' },
  tableRow: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', alignItems: 'center' },
  tableRowAlt: { backgroundColor: '#fcfcfc' },
  rowText: { fontSize: 13, color: colors.dark, textAlign: 'center' },
  rankBadge: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  rankNormal: { backgroundColor: 'transparent' },
  rankFirst: { backgroundColor: '#FFD700', elevation: 3 },
  rankSecond: { backgroundColor: '#C0C0C0', elevation: 2 },
  rankThird: { backgroundColor: '#CD7F32', elevation: 1 },
  emptyText: { textAlign: 'center', marginTop: 50, color: colors.secondary, fontSize: 16 },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalView: { width: '90%', backgroundColor: colors.card, borderRadius: 20, padding: 25, shadowColor: '#000', elevation: 5 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: 'bold' },
  input: { backgroundColor: '#f0f0f0', padding: 15, borderRadius: 10, marginBottom: 15, fontSize: 16 },
  label: { marginBottom: 10, fontWeight: '600', color: colors.secondary },
  levelSelector: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  levelButton: { padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', flex: 1, marginHorizontal: 5, alignItems: 'center' },
  levelButtonActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  levelText: { color: colors.dark },
  levelTextActive: { color: colors.white, fontWeight: 'bold' },
  saveButton: { backgroundColor: colors.success, padding: 15, borderRadius: 10, alignItems: 'center' },
  saveButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  detailHeader: { alignItems: 'center', marginBottom: 20 },
  detailName: { fontSize: 24, fontWeight: 'bold', color: colors.dark, marginTop: 10 },
  detailLevel: { fontSize: 16, color: colors.secondary },
  captainCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f9f9f9', padding: 10, borderRadius: 10, marginBottom: 20, alignSelf: 'center' },
  captainText: { marginLeft: 10, fontSize: 16, color: colors.dark },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 15 },
  statBox: { alignItems: 'center' },
  statNum: { fontSize: 20, fontWeight: 'bold', color: colors.dark },
  statTitle: { fontSize: 12, color: colors.secondary, marginTop: 2 },
  historyTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, marginLeft: 5 },
  noHistory: { fontStyle: 'italic', color: '#999', textAlign: 'center' },
  historyCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 10, marginBottom: 10, borderRadius: 10, borderWidth: 1, borderColor: '#eee' },
  historyTeam: { flex: 1, alignItems: 'center' },
  hTeamName: { fontSize: 14, textAlign: 'center' },
  historyScore: { width: 80, alignItems: 'center', backgroundColor: '#f0f0f0', padding: 5, borderRadius: 5 },
  scoreText: { fontWeight: 'bold', fontSize: 16 },
  historyDate: { fontSize: 10, color: '#777', marginTop: 2 },
});

export default TeamsScreen;