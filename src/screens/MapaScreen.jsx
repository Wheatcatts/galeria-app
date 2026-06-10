import { useState, useCallback } from 'react';
import {
  View, Text, Image, StyleSheet, ActivityIndicator,
  StatusBar, Modal, FlatList, TouchableOpacity, Dimensions
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { getAllPhotos } from '../database/db';

const LARGURA = Dimensions.get('window').width;

// Agrupa fotos que estão muito próximas (mesmo local)
function agruparFotos(fotos) {
  const grupos = [];
  const usadas = new Set();

  fotos.forEach((foto, i) => {
    if (usadas.has(i)) return;

    const grupo = [foto];
    usadas.add(i);

    fotos.forEach((outra, j) => {
      if (usadas.has(j)) return;
      const distLat = Math.abs(foto.latitude - outra.latitude);
      const distLng = Math.abs(foto.longitude - outra.longitude);
      if (distLat < 0.0005 && distLng < 0.0005) {
        grupo.push(outra);
        usadas.add(j);
      }
    });

    grupos.push({
      id: String(foto.id),
      latitude: foto.latitude,
      longitude: foto.longitude,
      fotos: grupo,
    });
  });

  return grupos;
}

function formatarData(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR') + ' • ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export default function MapaScreen() {
  const [grupos, setGrupos] = useState([]);
  const [regiao, setRegiao] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [grupoSelecionado, setGrupoSelecionado] = useState(null);
  const [indiceAtual, setIndiceAtual] = useState(0);

  useFocusEffect(
    useCallback(() => {
      carregarDados();
    }, [])
  );

  async function carregarDados() {
    setCarregando(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        setRegiao({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      }
      const dados = await getAllPhotos();
      setGrupos(agruparFotos(dados));
    } catch (e) {
      console.warn('Erro ao carregar mapa:', e);
    } finally {
      setCarregando(false);
    }
  }

  function abrirCarrossel(grupo) {
    setGrupoSelecionado(grupo);
    setIndiceAtual(0);
  }

  function fecharCarrossel() {
    setGrupoSelecionado(null);
    setIndiceAtual(0);
  }

  if (carregando) {
    return (
      <View style={styles.centro}>
        <StatusBar barStyle="light-content" backgroundColor="#0f0f1a" />
        <ActivityIndicator size="large" color="#7c3aed" />
        <Text style={styles.carregandoTexto}>Carregando mapa...</Text>
      </View>
    );
  }

  if (!regiao) {
    return (
      <View style={styles.centro}>
        <Text style={styles.erroTexto}>Não foi possível obter sua localização.</Text>
      </View>
    );
  }

  const totalFotos = grupos.reduce((acc, g) => acc + g.fotos.length, 0);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0f0f1a" />

      <MapView
        style={styles.mapa}
        initialRegion={regiao}
        userInterfaceStyle="dark"
      >
        {grupos.map((grupo) => (
          <Marker
            key={grupo.id}
            coordinate={{ latitude: grupo.latitude, longitude: grupo.longitude }}
            onPress={() => abrirCarrossel(grupo)}
          >
            {/* Pin customizado */}
            <View style={[styles.pin, grupo.fotos.length > 1 && styles.pinGrupo]}>
              <Text style={styles.pinTexto}>
                {grupo.fotos.length > 1 ? `📍 ${grupo.fotos.length}` : '📍'}
              </Text>
            </View>
          </Marker>
        ))}
      </MapView>

      {/* Badge total */}
      <View style={styles.badge}>
        <Text style={styles.badgeTexto}>
          📍 {totalFotos} {totalFotos === 1 ? 'foto' : 'fotos'} no mapa
        </Text>
      </View>

      {/* Modal carrossel */}
      <Modal visible={!!grupoSelecionado} transparent animationType="slide">
        <View style={styles.modalFundo}>
          <View style={styles.modalBox}>

            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitulo}>
                {grupoSelecionado?.fotos.length > 1
                  ? `📍 ${grupoSelecionado.fotos.length} fotos neste local`
                  : '📍 Foto neste local'}
              </Text>
              <TouchableOpacity onPress={fecharCarrossel} style={styles.btnFechar}>
                <Text style={styles.btnFecharTexto}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Carrossel */}
            <FlatList
              data={grupoSelecionado?.fotos}
              keyExtractor={(item) => String(item.id)}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const index = Math.round(e.nativeEvent.contentOffset.x / LARGURA);
                setIndiceAtual(index);
              }}
              renderItem={({ item }) => (
                <View style={styles.slide}>
                  <Image
                    source={{ uri: item.image_uri }}
                    style={styles.slideImagem}
                    resizeMode="cover"
                  />
                  <View style={styles.slideInfo}>
                    <Text style={styles.slideTitulo}>{item.title}</Text>
                    <Text style={styles.slideData}>{formatarData(item.created_at)}</Text>
                  </View>
                </View>
              )}
            />

            {/* Indicadores de página */}
            {grupoSelecionado?.fotos.length > 1 && (
              <View style={styles.indicadores}>
                {grupoSelecionado.fotos.map((_, i) => (
                  <View
                    key={i}
                    style={[styles.ponto, i === indiceAtual && styles.pontoAtivo]}
                  />
                ))}
              </View>
            )}

          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a' },
  mapa: { flex: 1 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f0f1a' },
  carregandoTexto: { marginTop: 12, color: '#6655aa', fontSize: 15 },
  erroTexto: { color: '#cc4466', fontSize: 15, textAlign: 'center', padding: 24 },

  // Pin customizado
  pin: {
    backgroundColor: '#7c3aed',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 2,
    borderColor: '#a855f7',
  },
  pinGrupo: {
    backgroundColor: '#5b21b6',
    borderColor: '#7c3aed',
    paddingHorizontal: 12,
  },
  pinTexto: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },

  // Badge
  badge: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  badgeTexto: { color: '#e0d7ff', fontSize: 13, fontWeight: 'bold' },

  // Modal
  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#1a1a2e',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderColor: '#2a2a3e',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  modalTitulo: {
    color: '#e0d7ff',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  btnFechar: {
    backgroundColor: '#2a2a3e',
    borderRadius: 20,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnFecharTexto: { color: '#aaa', fontSize: 14, fontWeight: 'bold' },

  // Carrossel
  slide: {
    width: LARGURA,
    paddingHorizontal: 20,
  },
  slideImagem: {
    width: '100%',
    height: 240,
    borderRadius: 16,
    marginBottom: 12,
  },
  slideInfo: {
    paddingHorizontal: 4,
  },
  slideTitulo: {
    color: '#e0d7ff',
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  slideData: {
    color: '#6655aa',
    fontSize: 13,
  },

  // Indicadores
  indicadores: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 14,
    gap: 6,
  },
  ponto: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#2a2a3e',
  },
  pontoAtivo: {
    backgroundColor: '#7c3aed',
    width: 20,
  },
});