import React, { useRef, useEffect } from 'react'; 
import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions, ImageProps, Animated } from 'react-native'; // Animated eklendi
import { useRouter } from 'expo-router'; 
import { LinearGradient } from 'expo-linear-gradient';
import * as Animatable from 'react-native-animatable';
import Colors from '../../src/constants/Colors'; 


const { width, height } = Dimensions.get('window');


const SoccerBall = require('../../assets/images/soccerball.png')
const Basketball = require('../../assets/images/basketball.png'); 



type AnimatableRef = {
    animate: (
        animation: string | object | object[], 
        config?: any 
    ) => Promise<any>;
} & React.Component;


const WelcomeScreen: React.FC = () => {
  const router = useRouter(); 
  
  
  const basketballRef = useRef<AnimatableRef>(null);
  const soccerRef = useRef<AnimatableRef>(null);

  const handleStart = () => {
    
    router.push('/Auth/LoginScreen'); 
  };
  

  useEffect(() => {
    const startContinuousRotation = () => {
        
      // Animasyon için Ref
      basketballRef.current?.animate({ 
          0: { rotate: '0deg' }, 
          1: { rotate: '360deg' } 
      }, 
    
      { 
          easing: 'linear', 
          duration: 10000, 
          iterationCount: 'infinite' 
      }
      );

      
      soccerRef.current?.animate({ 
          0: { rotate: '0deg' }, 
          1: { rotate: '-360deg' } 
      }, 
      { 
          easing: 'linear', 
          duration: 12000, 
          iterationCount: 'infinite' 
      }
      );
    };
    
   
    const timer = setTimeout(startContinuousRotation, 2500); 

    return () => clearTimeout(timer);
  }, []); 


  return (
    <LinearGradient colors={[Colors.primary, Colors.dark]} style={styles.container}>
      
     
      <Animatable.Image
        ref={basketballRef} // Ref eklendi
        animation="bounceInDown" 
        duration={2500}
        source={Basketball}
        style={[styles.ball, styles.basketball, { top: height * 0.05, left: width * 0.05 }]}
      />

      
      <Animatable.Image
        ref={soccerRef} // Ref eklendi
        animation="bounceInUp" 
        duration={2500}
        source={SoccerBall}
        style={[styles.ball, styles.soccerBall, { bottom: height * 0.05, right: width * 0.05 }]}
      />

     
      <View style={styles.content}>
        <Animatable.Text 
          animation="fadeIn" 
          duration={1500} 
          style={styles.title}
        >
          ⚡ MatchUp ⚡
        </Animatable.Text>

        <Animatable.Text 
          animation="fadeIn" 
          delay={500} 
          duration={1500} 
          style={styles.subtitle}
        >
          Kadronu kur, Rakibini Bul!
        </Animatable.Text>

        <Animatable.View 
          animation="fadeInUp" 
          delay={1000} 
          duration={1500}
        >
          <TouchableOpacity
            style={styles.button}
            activeOpacity={0.8}
            onPress={handleStart}
          >
            <Text style={styles.buttonText}>Başla</Text>
          </TouchableOpacity>
        </Animatable.View>
      </View>
      
    </LinearGradient>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10, 
  },
  ball: {
    position: 'absolute',
    width: 120, 
    height: 120, 
    opacity: 0.25, 
    resizeMode: 'contain',
    zIndex: 5, 
    
    
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 6 }, 
    shadowOpacity: 0.4, 
    shadowRadius: 8,
    elevation: 10, 
  },
  basketball: {},
  soccerBall: {},
  title: {
    fontSize: 40,
    color: Colors.white,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 20,
    color: Colors.white,
    marginBottom: 50,
  },
  button: {
    backgroundColor: Colors.success,
    paddingVertical: 14,
    paddingHorizontal: 50,
    borderRadius: 30,
    shadowColor: Colors.dark, 
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  buttonText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: '600',
  },
});

export default WelcomeScreen;
