import { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { initDB } from './src/database/db';
import GaleriaScreen from './src/screens/GaleriaScreen';
import MapaScreen from './src/screens/MapaScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  useEffect(() => {
    initDB();
  }, []);

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#0f0f1a' },
          headerTintColor: '#e0d7ff',
          tabBarStyle: { backgroundColor: '#1a1a2e', borderTopColor: '#2a2a3e' },
          tabBarActiveTintColor: '#7c3aed',
          tabBarInactiveTintColor: '#555',
        }}
      >
        <Tab.Screen
          name="Galeria"
          component={GaleriaScreen}
          options={{ tabBarLabel: '📷 Galeria' }}
        />
        <Tab.Screen
          name="Mapa"
          component={MapaScreen}
          options={{ tabBarLabel: '🗺️ Mapa' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}