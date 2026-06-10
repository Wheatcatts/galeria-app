import { useEffect, useState } from 'react';
import {
  View, Text, FlatList, Image, TouchableOpacity,
  Alert, TextInput, StyleSheet, Modal, StatusBar,
  KeyboardAvoidingView, Platform, ScrollView
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { getAllPhotos, insertPhoto, deletePhoto, updatePhotoTitle } from '../database/db';

export default function GaleriaScreen() {
  const [fotos, setFotos] = useState([]);
  const [titulo, setTitulo] = useState('');
  const [modalVisivel, setModalVisivel] = useState(false);
  const [modalEdicaoVisivel, setModalEdicaoVisivel] = useState(false);
  const [fotoEditando, setFotoEditando] = useState(null);
  const [tituloEditado, setTituloEditado] = useState('');
  const [busca, setBusca] = useState('');
  const [filtroData, setFiltroData] = useState('todos'); // 'todos', 'hoje', 'semana', 'mes'

  useEffect(() => {
    carregarFotos();
  }, []);

  function fotosFiltradas() {
    const agora = new Date();

    return fotos.filter((foto) => {
        // Filtro por título
        const buscaOk = foto.title.toLowerCase().includes(busca.toLowerCase());

        // Filtro por data
        const data = new Date(foto.created_at);
        let dataOk = true;

        if (filtroData === 'hoje') {
        dataOk = data.toDateString() === agora.toDateString();
        } else if (filtroData === 'semana') {
        const diff = (agora - data) / (1000 * 60 * 60 * 24);
        dataOk = diff <= 7;
        } else if (filtroData === 'mes') {
        dataOk = data.getMonth() === agora.getMonth() &&
                    data.getFullYear() === agora.getFullYear();
        }

        return buscaOk && dataOk;
    });
  }

  async function carregarFotos() {
    try {
      const dados = await getAllPhotos();
      setFotos(dados);
    } catch (e) {
      Alert.alert('Erro', 'Não foi possível carregar as fotos.');
    }
  }

  async function adicionarFoto(usarCamera = false) {
    if (!titulo.trim()) {
        Alert.alert('Atenção', 'Informe um título antes de escolher a foto.');
        return;
    }

    // Pedir permissões
    if (usarCamera) {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
        Alert.alert('Permissão negada', 'Precisamos acessar sua câmera.');
        return;
        }
    } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
        Alert.alert('Permissão negada', 'Precisamos acessar sua galeria.');
        return;
        }
    }

    const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
    if (locStatus !== 'granted') {
        Alert.alert('Permissão negada', 'Precisamos acessar sua localização.');
        return;
    }

    // Abrir câmera ou galeria
    const result = usarCamera
        ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.7,
        });

    if (result.canceled) return;

    // Capturar localização
    const location = await Location.getCurrentPositionAsync({});

    // Salvar no banco
    await insertPhoto(
        titulo,
        result.assets[0].uri,
        location.coords.latitude,
        location.coords.longitude
    );

    setTitulo('');
    setModalVisivel(false);
    carregarFotos();
  }

  async function confirmarExclusao(id) {
    Alert.alert('Excluir foto', 'Deseja remover esta foto?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir', style: 'destructive',
        onPress: async () => {
          await deletePhoto(id);
          carregarFotos();
        }
      }
    ]);
  }

  function abrirEdicao(foto) {
    setFotoEditando(foto);
    setTituloEditado(foto.title);
    setModalEdicaoVisivel(true);
  }

  async function salvarEdicao() {
    if (!tituloEditado.trim()) {
        Alert.alert('Atenção', 'O título não pode ficar vazio.');
        return;
    }
    await updatePhotoTitle(fotoEditando.id, tituloEditado);
    setModalEdicaoVisivel(false);
    setFotoEditando(null);
    carregarFotos();
  }

  function formatarData(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('pt-BR') + ' • ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0f0f1a" />

      <View style={styles.buscaContainer}>
        <TextInput
            style={styles.buscaInput}
            placeholder="🔍 Buscar por título..."
            placeholderTextColor="#555"
            value={busca}
            onChangeText={setBusca}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtrosScroll}
        contentContainerStyle={styles.filtrosContainer}
        >
        {[
            { label: '📅 Todos', valor: 'todos' },
            { label: '🌅 Hoje', valor: 'hoje' },
            { label: '📆 Esta semana', valor: 'semana' },
            { label: '🗓️ Este mês', valor: 'mes' },
        ].map((f) => (
            <TouchableOpacity
            key={f.valor}
            style={[styles.filtroBotao, filtroData === f.valor && styles.filtroBotaoAtivo]}
            onPress={() => setFiltroData(f.valor)}
            >
            <Text style={[styles.filtroTexto, filtroData === f.valor && styles.filtroTextoAtivo]}>
                {f.label}
            </Text>
            </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={fotosFiltradas()}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        contentContainerStyle={styles.lista}
        ListEmptyComponent={
          <View style={styles.vazioContainer}>
            <Text style={styles.vazioEmoji}>{busca || filtroData !== 'todos' ? '🔍' : '🌌'}</Text>
            <Text style={styles.vazioTexto}>
                {busca || filtroData !== 'todos' ? 'Nenhuma foto encontrada' : 'Nenhuma foto ainda'}
            </Text>
            <Text style={styles.vazioSub}>
                {busca || filtroData !== 'todos' ? 'Tente outro filtro ou busca' : 'Toque em adicionar para começar'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Image source={{ uri: item.image_uri }} style={styles.imagem} />
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitulo} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.cardData}>{formatarData(item.created_at)}</Text>
            </View>
            <TouchableOpacity style={styles.btnEditar} onPress={() => abrirEdicao(item)}>
              <Text style={styles.btnEditarTexto}>✏️ Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnExcluir} onPress={() => confirmarExclusao(item.id)}>
              <Text style={styles.btnExcluirTexto}>🗑️ Excluir</Text>
            </TouchableOpacity>
          </View>
        )}
      />

      <TouchableOpacity style={styles.btnAdicionar} onPress={() => setModalVisivel(true)}>
        <Text style={styles.btnAdicionarTexto}>＋ Adicionar Foto</Text>
      </TouchableOpacity>

      <Modal visible={modalVisivel} transparent animationType="slide">
        <KeyboardAvoidingView
        style={styles.modalFundo}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalBox}>
            <Text style={styles.modalTitulo}>📷 Nova Foto</Text>
            <Text style={styles.modalSub}>Dê um nome para essa memória</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Pôr do sol na praia"
              placeholderTextColor="#555"
              value={titulo}
              onChangeText={setTitulo}
            />
            <TouchableOpacity style={styles.btnConfirmar} onPress={() => adicionarFoto(false)}>
                <Text style={styles.btnConfirmarTexto}>🖼️ Escolher da Galeria</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.btnConfirmar, styles.btnCamera]} onPress={() => adicionarFoto(true)}>
                <Text style={styles.btnConfirmarTexto}>📷 Usar Câmera</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnCancelar} onPress={() => { setModalVisivel(false); setTitulo(''); }}>
                <Text style={styles.btnCancelarTexto}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <Modal visible={modalEdicaoVisivel} transparent animationType="slide">
        <KeyboardAvoidingView
            style={styles.modalFundo}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.modalBox}>
            <Text style={styles.modalTitulo}>✏️ Editar Título</Text>
            <Text style={styles.modalSub}>Altere o nome desta foto</Text>
            <TextInput
                style={styles.input}
                placeholder="Novo título"
                placeholderTextColor="#555"
                value={tituloEditado}
                onChangeText={setTituloEditado}
            />
            <TouchableOpacity style={styles.btnConfirmar} onPress={salvarEdicao}>
                <Text style={styles.btnConfirmarTexto}>Salvar</Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={styles.btnCancelar}
                onPress={() => { setModalEdicaoVisivel(false); setFotoEditando(null); }}
            >
                <Text style={styles.btnCancelarTexto}>Cancelar</Text>
            </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f1a',
  },
  lista: {
    padding: 12,
    paddingBottom: 100,
  },

  // Estado vazio
  vazioContainer: {
    alignItems: 'center',
    marginTop: 80,
  },
  vazioEmoji: {
    fontSize: 52,
    marginBottom: 12,
  },
  vazioTexto: {
    color: '#ccc',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  vazioSub: {
    color: '#555',
    fontSize: 14,
  },

  // Card
  card: {
    flex: 1,
    margin: 6,
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  imagem: {
    width: '100%',
    height: 140,
  },
  cardInfo: {
    padding: 8,
  },
  cardTitulo: {
    color: '#e0d7ff',
    fontWeight: 'bold',
    fontSize: 13,
    marginBottom: 2,
  },
  cardData: {
    color: '#6655aa',
    fontSize: 11,
  },
  btnExcluir: {
    flex: 1,
    padding: 8,
    alignItems: 'center',
  },
  btnExcluirTexto: {
    color: '#cc4466',
    fontSize: 12,
  },

  cardAcoes: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#2a2a3e',
  },
  btnEditar: {
    flex: 1,
    padding: 8,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: '#2a2a3e',
  },
  btnEditarTexto: {
    color: '#7c3aed',
    fontSize: 12,
  },

  // Botão principal
  btnAdicionar: {
    position: 'absolute',
    bottom: 24,
    left: 24,
    right: 24,
    backgroundColor: '#7c3aed',
    borderRadius: 30,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  btnAdicionarTexto: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 0.5,
  },

  // Modal
  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#1a1a2e',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 28,
    borderTopWidth: 1,
    borderColor: '#2a2a3e',
  },
  modalTitulo: {
    color: '#e0d7ff',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  modalSub: {
    color: '#6655aa',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#0f0f1a',
    borderWidth: 1,
    borderColor: '#2a2a3e',
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    color: '#e0d7ff',
    marginBottom: 14,
  },
  btnConfirmar: {
    backgroundColor: '#7c3aed',
    borderRadius: 14,
    padding: 15,
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  btnCamera: {
    backgroundColor: '#5b21b6',
    marginBottom: 0,
  },
  btnConfirmarTexto: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  btnCancelar: {
    padding: 12,
    alignItems: 'center',
  },
  btnCancelarTexto: {
    color: '#6655aa',
    fontSize: 14,
  },
  buscaContainer: {
  paddingHorizontal: 12,
  paddingTop: 12,
  paddingBottom: 6,
  },
  buscaInput: {
  backgroundColor: '#1a1a2e',
  borderWidth: 1,
  borderColor: '#2a2a3e',
  borderRadius: 14,
  padding: 12,
  fontSize: 14,
  color: '#e0d7ff',
  },
  filtrosScroll: {
  paddingBottom: 6,
  },
  filtrosContainer: {
  paddingHorizontal: 12,
  gap: 8,
  },
  filtroBotao: {
  paddingHorizontal: 14,
  paddingVertical: 7,
  borderRadius: 20,
  backgroundColor: '#1a1a2e',
  borderWidth: 1,
  borderColor: '#2a2a3e',
  },
  filtroBotaoAtivo: {
  backgroundColor: '#7c3aed',
  borderColor: '#7c3aed',
  },
  filtroTexto: {
  color: '#6655aa',
  fontSize: 13,
  },
  filtroTextoAtivo: {
  color: '#fff',
  fontWeight: 'bold',
},
});