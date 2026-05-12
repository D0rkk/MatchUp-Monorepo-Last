import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import Colors from '../src/constants/Colors';

const StartPage = () => {
  // Root layout navigation guard otomatik yönlendirecek
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.dark }}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
};

export default StartPage;
