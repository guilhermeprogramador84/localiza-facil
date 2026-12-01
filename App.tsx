
import React, { useState, useEffect, createContext, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Stack = createNativeStackNavigator();
const HistoryContext = createContext<any>(null);
const STORAGE_KEY = 'localiza_facil_historico';

// Componente reutilizável de botão
function Button({ title, onPress, secondary = false, disabled = false }: any) {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        secondary && styles.secondaryButton,
        disabled && { opacity: 0.5 },
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[
        styles.buttonText,
        secondary && styles.secondaryText,
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

// TELA 1 - Início
function HomeScreen({ navigation }: any) {
  return (
    <ScrollView contentContainerStyle={styles.home}>
      <View style={styles.logo}>
        <Text style={styles.logoText}>📍</Text>
      </View>

      <Text style={styles.title}>Localiza Fácil</Text>

      <Text style={styles.subtitle}>
        Descubra sua localização e registre os lugares visitados.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Bem-vindo!</Text>
        <Text style={styles.description}>
          Consulte suas coordenadas geográficas e salve seus lugares favoritos.
        </Text>
      </View>

      <Button
        title="Minha localização"
        onPress={() => navigation.navigate('Localizacao')}
      />

      <Button
        title="Lugares visitados"
        secondary
        onPress={() => navigation.navigate('Historico')}
      />

      <Text style={styles.footer}>
        Projeto acadêmico • React Native
      </Text>
    </ScrollView>
  );
}

// TELA 2 - Localização atual
function LocationScreen({ navigation }: any) {
  const [position, setPosition] = useState<any>(null);
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(
    'Toque no botão para consultar sua localização.'
  );

  const { savePlace } = useContext(HistoryContext);

  async function getLocation() {
    setLoading(true);
    setPosition(null);
    setAddress('');
    setMessage('');

    try {
      // Solicita permissão ao usuário
      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        setMessage(
          'Permissão negada. Autorize a localização nas configurações do dispositivo.'
        );
        return;
      }

      // Obtém as coordenadas atuais
      const result = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setPosition(result.coords);

      // Tenta obter o endereço aproximado
      try {
        const places = await Location.reverseGeocodeAsync({
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
        });

        if (places.length > 0) {
          const place = places[0];

          setAddress(
            [place.street, place.district, place.city, place.region]
              .filter(Boolean)
              .join(', ') || 'Endereço indisponível'
          );
        } else {
          setAddress('Endereço indisponível');
        }
      } catch {
        setAddress('Endereço indisponível neste dispositivo');
      }

      setMessage('Localização encontrada com sucesso!');
    } catch {
      setMessage(
        'Não foi possível obter a localização. Verifique o GPS e tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function registerPlace() {
    if (!position || saving) return;

    setSaving(true);

    try {
      await savePlace({
        id: Date.now().toString(),
        latitude: position.latitude,
        longitude: position.longitude,
        address: address,
        date: new Date().toLocaleString('pt-BR'),
      });

      setMessage('Lugar salvo com sucesso!');
    } catch {
      setMessage('Não foi possível salvar o lugar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Onde estou?</Text>

      <Text style={styles.subtitle}>
        Consulte sua localização atual.
      </Text>

      <View style={styles.card}>
        {loading ? (
          <ActivityIndicator size="large" color="#2563EB" />
        ) : position ? (
          <>
            <Text style={styles.label}>Latitude</Text>
            <Text style={styles.value}>
              {position.latitude.toFixed(6)}
            </Text>

            <Text style={styles.label}>Longitude</Text>
            <Text style={styles.value}>
              {position.longitude.toFixed(6)}
            </Text>

            <Text style={styles.label}>Endereço aproximado</Text>
            <Text style={styles.description}>{address}</Text>
          </>
        ) : (
          <Text style={styles.description}>
            Nenhuma localização consultada.
          </Text>
        )}
      </View>

      <Text style={styles.message}>{message}</Text>

      <Button
        title={loading ? 'Consultando...' : 'Obter localização'}
        onPress={getLocation}
        disabled={loading || saving}
      />

      <Button
        title={saving ? 'Salvando...' : 'Salvar lugar'}
        onPress={registerPlace}
        disabled={!position || loading || saving}
        secondary
      />

      <Button
        title="Ver lugares visitados"
        secondary
        onPress={() => navigation.navigate('Historico')}
      />
    </ScrollView>
  );
}

// TELA 3 - Histórico
function HistoryScreen() {
  const { history, deletePlace, ready, storageError } =
    useContext(HistoryContext);

  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function remove(id: string) {
    setBusy(true);

    try {
      await deletePlace(id);
      setMessage('Registro excluído.');
    } catch {
      setMessage('Não foi possível excluir o registro.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Meu histórico</Text>

      <Text style={styles.subtitle}>
        Lugares registrados no dispositivo.
      </Text>

      {!ready && (
        <ActivityIndicator color="#2563EB" />
      )}

      {!!storageError && (
        <Text style={styles.message}>{storageError}</Text>
      )}

      {ready && history.length === 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Nenhum lugar salvo
          </Text>
          <Text style={styles.description}>
            Consulte sua localização e salve seu primeiro lugar.
          </Text>
        </View>
      )}

      {history.map((place: any) => (
        <View key={place.id} style={styles.card}>
          <Text style={styles.cardTitle}>
            📍 {place.address || 'Local registrado'}
          </Text>

          <Text style={styles.description}>
            Latitude: {place.latitude.toFixed(6)}
          </Text>

          <Text style={styles.description}>
            Longitude: {place.longitude.toFixed(6)}
          </Text>

          <Text style={styles.label}>
            Registrado em: {place.date}
          </Text>

          <TouchableOpacity
            disabled={busy}
            onPress={() => remove(place.id)}
            style={styles.deleteButton}
          >
            <Text style={styles.deleteText}>
              Excluir registro
            </Text>
          </TouchableOpacity>
        </View>
      ))}

      <Text style={styles.message}>{message}</Text>
    </ScrollView>
  );
}

// Componente principal
export default function App() {
  const [history, setHistory] = useState<any[]>([]);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState('');

  // Recupera os lugares salvos ao abrir o aplicativo
  useEffect(() => {
    async function loadHistory() {
      try {
        const data = await AsyncStorage.getItem(STORAGE_KEY);

        if (data) {
          const parsed = JSON.parse(data);

          if (Array.isArray(parsed)) {
            setHistory(parsed);
          }
        }
      } catch {
        setStorageError('Não foi possível carregar o histórico.');
      } finally {
        setReady(true);
      }
    }

    loadHistory();
  }, []);

  // Salva os registros permanentemente no dispositivo
  async function savePlace(place: any) {
    if (!ready || storageError) {
      throw new Error('Armazenamento indisponível');
    }

    const updated = [place, ...history];

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    );

    setHistory(updated);
  }

  // Exclui um registro
  async function deletePlace(id: string) {
    if (!ready || storageError) {
      throw new Error('Armazenamento indisponível');
    }

    const updated = history.filter(place => place.id !== id);

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    );

    setHistory(updated);
  }

  // Navegação entre as três telas
  return (
    <HistoryContext.Provider
      value={{
        history,
        savePlace,
        deletePlace,
        ready,
        storageError,
      }}
    >
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: '#FFFFFF' },
            headerTintColor: '#17356F',
            headerTitleStyle: { fontWeight: 'bold' },
            contentStyle: { backgroundColor: '#F4F7FC' },
          }}
        >
          <Stack.Screen
            name="Inicio"
            component={HomeScreen}
            options={{ title: 'Localiza Fácil' }}
          />

          <Stack.Screen
            name="Localizacao"
            component={LocationScreen}
            options={{ title: 'Minha localização' }}
          />

          <Stack.Screen
            name="Historico"
            component={HistoryScreen}
            options={{ title: 'Lugares visitados' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </HistoryContext.Provider>
  );
}

// Estilização do aplicativo
const styles = StyleSheet.create({
  home: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F4F7FC',
  },
  container: {
    flexGrow: 1,
    padding: 24,
    backgroundColor: '#F4F7FC',
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#DBEAFE',
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  logoText: {
    fontSize: 48,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#17356F',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 23,
    marginBottom: 28,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#17356F',
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    color: '#64748B',
  },
  button: {
    backgroundColor: '#2563EB',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  secondaryButton: {
    backgroundColor: '#DBEAFE',
  },
  secondaryText: {
    color: '#17356F',
  },
  label: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 12,
    marginBottom: 6,
  },
  value: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#17356F',
  },
  message: {
    color: '#475569',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  deleteButton: {
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    alignItems: 'center',
  },
  deleteText: {
    color: '#B91C1C',
    fontWeight: 'bold',
  },
  footer: {
    color: '#94A3B8',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 24,
  },
});
