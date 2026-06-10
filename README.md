# 📷 Galeria de Imagens com Mapa e SQLite

Aplicativo mobile desenvolvido em React Native (Expo) como trabalho prático da disciplina de **Desenvolvimento Mobile** — Prof. Allan da Silva.

O app permite capturar ou selecionar imagens, associar cada uma a uma localização geográfica, exibir as fotos em uma galeria e visualizar os pontos no mapa — tudo com persistência local via SQLite.

---

## 🚀 Funcionalidades

- Adicionar imagem da galeria do celular
- Capturar localização automática no momento do cadastro
- Salvar título, imagem, latitude, longitude e data no SQLite
- Listar todas as fotos em grade
- Excluir fotos da galeria
- Visualizar marcadores no mapa com miniatura e título ao tocar
- Dados persistem após fechar e reabrir o app

---

## 🧰 Tecnologias utilizadas

- [React Native](https://reactnative.dev/) com [Expo](https://expo.dev/) SDK 54
- `expo-sqlite` — persistência local
- `expo-image-picker` — seleção de imagens
- `expo-location` — geolocalização
- `react-native-maps` — mapa com marcadores
- `@react-navigation/bottom-tabs` — navegação por abas

---

## 📁 Estrutura do projeto

```
galeria-app/
├── App.js                  # Entrada do app, navegação e init do banco
├── src/
│   ├── database/
│   │   └── db.js           # Camada de acesso ao SQLite
│   ├── screens/
│   │   ├── GaleriaScreen.jsx  # Tela de galeria com cadastro e exclusão
│   │   └── MapaScreen.jsx     # Tela de mapa com marcadores
│   └── components/
│       └── FotoCard.jsx    # Componente de card de foto
├── assets/
└── package.json
```

---

## ▶️ Como executar

### Pré-requisitos

- [Node.js](https://nodejs.org/) instalado
- [Expo Go](https://expo.dev/go) instalado no celular (iOS ou Android)

### Passos

1. Clone o repositório:
```bash
git clone https://github.com/seu-usuario/galeria-app.git
cd galeria-app
```

2. Instale as dependências:
```bash
npm install
```

3. Inicie o projeto:
```bash
npx expo start
```

4. Escaneie o QR Code com o aplicativo **Expo Go** no celular.

---

## 🗃️ Modelo do banco de dados

Tabela `photos`:

| Campo | Tipo | Descrição |
|---|---|---|
| id | INTEGER | Chave primária autoincrementada |
| title | TEXT | Título da foto |
| image_uri | TEXT | Caminho local da imagem |
| latitude | REAL | Latitude da localização |
| longitude | REAL | Longitude da localização |
| created_at | TEXT | Data e hora do cadastro (ISO 8601) |

---

## 📱 Telas

**Galeria** — exibe as fotos em grade com título, data e botão de exclusão. Botão para adicionar nova foto abre um modal para digitar o título e selecionar a imagem.

**Mapa** — exibe um mapa centralizado na localização atual com marcadores em cada ponto onde uma foto foi registrada. Ao tocar no marcador, aparece um balão com o título e miniatura da foto.