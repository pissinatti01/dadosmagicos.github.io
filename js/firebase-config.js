/**
 * Configuração do Firebase (Auth + Cloud Firestore) para a Dados Mágicos.
 *
 * Para ativar o banco de dados real na nuvem para cada cliente:
 * 1. Crie um projeto gratuito em https://console.firebase.google.com/
 * 2. Adicione um aplicativo Web e cole os dados do firebaseConfig abaixo.
 * 3. Ative Authentication (E-mail/Senha e Google) e Cloud Firestore.
 * 4. Publique o arquivo firestore.rules incluído neste repositório.
 *
 * Enquanto apiKey estiver com o valor de exemplo abaixo, o site funciona em
 * "Modo Demonstração Local" com isolamento por usuário no navegador.
 */
export const FIREBASE_CONFIG = {
  apiKey: "COLOQUE_SUA_API_KEY_AQUI",
  authDomain: "seu-projeto.firebaseapp.com",
  projectId: "seu-projeto",
  storageBucket: "seu-projeto.firebasestorage.app",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:0000000000000000"
};

export function isFirebaseConfigured() {
  return (
    Boolean(FIREBASE_CONFIG.apiKey) &&
    !FIREBASE_CONFIG.apiKey.includes("COLOQUE_SUA_API_KEY") &&
    Boolean(FIREBASE_CONFIG.projectId) &&
    FIREBASE_CONFIG.projectId !== "seu-projeto"
  );
}
