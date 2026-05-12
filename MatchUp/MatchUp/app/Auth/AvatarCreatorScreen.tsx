import React, { useRef } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import Colors from '../../src/constants/Colors';

const AvatarCreatorScreen: React.FC = () => {
    const router = useRouter();
    const webViewRef = useRef<WebView>(null);

    // Ready Player Me URL'si
    // 'clearCache' her seferinde temiz başlamasını sağlar
    // 'frameApi' etkileşim için gereklidir
    // 'bodyType=halfbody' SADECE SURAT/ÜST GÖVDE (Memoji tarzı) için önemlidir.
    const subdomain = 'demo'; // Kendi subdomain'inizi readyplayer.me'den alabilirsiniz
    const avatarUrl = `https://${subdomain}.readyplayer.me/avatar?frameApi&clearCache&bodyType=halfbody&camera=portrait`;

    /**
     * WebView'dan gelen mesajları dinler.
     * Avatar oluşturulduğunda RPM bize bir URL gönderir.
     */
    const handleWebViewMessage = (event: any) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);

            // Avatar oluşturma tamamlandı
            if (data.eventName === 'v1.avatar.exported') {
                const avatarLink = data.data.url;
                console.log("Avatar Oluşturuldu:", avatarLink);
                
                // TODO: Bu linki Backend'e (kullanıcı profiline) kaydet
                // Şimdilik simüle ediyoruz ve ana ekrana geçiyoruz.
                
                // Avatar linkini parametre olarak geçebilir veya Context'e kaydedebilirsiniz
                router.replace('/main');
            }
        } catch (error) {
            console.log("WebView Mesaj Hatası:", error);
        }
    };

    // WebView yüklendikten sonra çalışacak JS kodu (RPM entegrasyonu için)
    const injectedJavaScript = `
        window.addEventListener('message', function(event) {
            window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
        });
        true; // note: this is required, or you'll sometimes get silent failures
    `;

    return (
        <View style={styles.container}>
            <WebView
                ref={webViewRef}
                source={{ uri: avatarUrl }}
                style={styles.webview}
                onMessage={handleWebViewMessage}
                injectedJavaScript={injectedJavaScript}
                startInLoadingState={true}
                renderLoading={() => (
                    <View style={styles.loading}>
                        <ActivityIndicator size="large" color={Colors.primary} />
                    </View>
                )}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark,
        paddingTop: 40, // Status bar için boşluk
    },
    webview: {
        flex: 1,
        backgroundColor: Colors.dark,
    },
    loading: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.dark,
    }
});

export default AvatarCreatorScreen;