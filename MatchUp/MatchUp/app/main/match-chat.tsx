import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator, Image } from 'react-native';
import Colors from '../../src/constants/Colors';
import { ArrowLeft, Send } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { getMatchMessages } from '../../src/api/matchApi'; // Yeni API'miz
import io from 'socket.io-client';

// DİKKAT: Buraya kendi güncel IPv4 adresini yaz!
const SOCKET_URL = 'http://192.168.1.106:5000';

export default function MatchChatScreen() {
    const router = useRouter();
    const { user } = useAuth();
    
    // URL'den Maç ID'sini ve Maç Başlığını güvenli şekilde al
    const params = useLocalSearchParams(); 
    const matchId = typeof params.id === 'string' ? parseInt(params.id, 10) : (Array.isArray(params.id) ? parseInt(params.id[0], 10) : 0);
    const matchTitle = params.title as string || 'Maç Detayı'; // Örn: "Galatasaray vs Fenerbahçe"

    const [messages, setMessages] = useState<any[]>([]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(true);
    
    const socketRef = useRef<any>(null);
    const flatListRef = useRef<FlatList>(null);

    useEffect(() => {
        if (!matchId || matchId === 0) return;

        const fetchMessages = async () => {
            try {
                const data = await getMatchMessages(matchId);
                setMessages(data);
            } catch (error) {
                console.error("Eski maç mesajları çekilemedi", error);
            } finally {
                setLoading(false);
            }
        };

        fetchMessages();

        // Soket Bağlantısı ve Maç Odasına Katılım
        socketRef.current = io(SOCKET_URL);
        socketRef.current.emit('join_match_room', matchId);

        // Yeni maç mesajı geldiğinde dinle
        socketRef.current.on('receive_match_message', (newMessage: any) => {
            setMessages((prevMessages) => [...prevMessages, newMessage]);
        });

        return () => {
            if (socketRef.current) socketRef.current.disconnect();
        };
    }, [matchId]);

    const sendMessage = () => {
        if (inputText.trim() === '' || !matchId) return;

        const messageData = {
            matchId: matchId,
            userId: user?.id,
            userName: user?.fullName || 'Kullanıcı',
            avatarUrl: user?.avatarUrl,
            message: inputText.trim(),
        };

        socketRef.current.emit('send_match_message', messageData);
        setInputText('');
    };

    const renderMessage = ({ item }: { item: any }) => {
        const isMyMessage = item.user_id === user?.id;

        return (
            <View style={[styles.messageWrapper, isMyMessage ? styles.myMessageWrapper : styles.otherMessageWrapper]}>
                {!isMyMessage && (
                    <Image source={{ uri: item.avatar_url || "https://models.readyplayer.me/64b5853a00959441295321e2.png?bodyType=halfbody" }} style={styles.messageAvatar} />
                )}
                
                <View style={[styles.messageBubble, isMyMessage ? styles.myMessageBubble : styles.otherMessageBubble]}>
                    {!isMyMessage && <Text style={styles.senderName}>{item.user_name?.split(' ')[0]}</Text>}
                    <Text style={[styles.messageText, isMyMessage ? { color: 'white' } : { color: Colors.dark }]}>
                        {item.message}
                    </Text>
                    <Text style={[styles.messageTime, isMyMessage ? { color: 'rgba(255,255,255,0.7)' } : { color: Colors.secondary }]}>
                        {new Date(item.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft size={24} color={Colors.white} />
                </TouchableOpacity>
                <View style={{flex: 1}}>
                    <Text style={styles.headerTitle} numberOfLines={1}>{matchTitle}</Text>
                    <Text style={styles.headerSubtitle}>Kaptanlar & Takım Sohbeti</Text>
                </View>
            </View>

            {loading ? (
                <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
                    <ActivityIndicator size="large" color={Colors.warning} />
                </View>
            ) : (
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={(item, index) => item.id ? item.id.toString() : index.toString()}
                    renderItem={renderMessage}
                    contentContainerStyle={styles.messagesContainer}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
                    onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
                />
            )}

            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    placeholder="Maç hakkında bir şeyler yaz..."
                    placeholderTextColor={Colors.secondary}
                    value={inputText}
                    onChangeText={setInputText}
                    multiline
                />
                <TouchableOpacity style={[styles.sendButton, inputText.trim() === '' && {backgroundColor: Colors.lightGray}]} onPress={sendMessage} disabled={inputText.trim() === ''}>
                    <Send size={20} color={Colors.white} />
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    // Maç sohbeti takım sohbetinden ayrılsın diye rengini Uyarı (Turuncu/Sarı) veya farklı bir tona çekebiliriz. Şimdilik warning kullandım.
    header: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.warning, paddingTop: 50, paddingBottom: 15, paddingHorizontal: 15, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
    backButton: { marginRight: 15 },
    headerTitle: { fontSize: 16, fontWeight: 'bold', color: Colors.white, paddingRight: 10 },
    headerSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
    messagesContainer: { padding: 15, paddingBottom: 20 },
    messageWrapper: { flexDirection: 'row', marginBottom: 15, alignItems: 'flex-end' },
    myMessageWrapper: { justifyContent: 'flex-end' },
    otherMessageWrapper: { justifyContent: 'flex-start' },
    messageAvatar: { width: 30, height: 30, borderRadius: 15, marginRight: 10, backgroundColor: '#ddd' },
    messageBubble: { maxWidth: '75%', padding: 12, borderRadius: 20, elevation: 1 },
    myMessageBubble: { backgroundColor: Colors.warning, borderBottomRightRadius: 5 }, // Benim mesajım da o tonda
    otherMessageBubble: { backgroundColor: Colors.white, borderBottomLeftRadius: 5 },
    senderName: { fontSize: 12, fontWeight: 'bold', color: Colors.warning, marginBottom: 5 },
    messageText: { fontSize: 15, lineHeight: 20 },
    messageTime: { fontSize: 10, alignSelf: 'flex-end', marginTop: 5 },
    inputContainer: { flexDirection: 'row', padding: 10, backgroundColor: Colors.white, alignItems: 'flex-end', borderTopWidth: 1, borderTopColor: '#eee' },
    input: { flex: 1, backgroundColor: '#f0f0f0', borderRadius: 20, paddingHorizontal: 15, paddingTop: 12, paddingBottom: 12, maxHeight: 100, fontSize: 15, color: Colors.dark },
    sendButton: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: Colors.warning, justifyContent: 'center', alignItems: 'center', marginLeft: 10, marginBottom: 2 }
});