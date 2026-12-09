# Como Ativar o Banco de Dados Seguro (Firebase) na Dados Mágicos

O site funciona **imediatamente** em **Modo Demonstração Local** (salvando cadastro, carrinho e pedidos por cliente isoladamente no navegador) e está pronto para conectar ao **Firebase Authentication + Cloud Firestore** na nuvem sem precisar de servidor próprio (ideal para GitHub Pages).

## 1. Criar o projeto no Firebase
1. Acesse [console.firebase.google.com](https://console.firebase.google.com/) e clique em **Adicionar projeto**.
2. No painel lateral, vá em **Criação > Authentication > Vamos começar**:
   - Ative **E-mail/senha**.
   - Ative **Google** (opcional, já integrado no botão "Continuar com Google").
   - Em **Authentication > Settings > Authorized domains**, adicione o domínio do GitHub Pages (ex.: `dadosmagicos.github.io` ou `pissinatti01.github.io`) e `localhost` para testes locais.
3. Vá em **Criação > Firestore Database > Criar banco de dados** (modo de produção).

## 2. Conectar as credenciais no site
1. Nas configurações do projeto Firebase (**Configurações do projeto > Seus aplicativos > Web `</>`**), copie o objeto `firebaseConfig`.
2. Cole os valores em [js/firebase-config.js](js/firebase-config.js).

## 3. Publicar as regras de segurança (`firestore.rules`)
As regras em [firestore.rules](firestore.rules) garantem que **cada cliente só lê e grava o próprio perfil, carrinho e pedidos**, bloqueiam escalação de privilégio e validam todos os campos.

Se tiver o Firebase CLI instalado, publique apenas as regras:
```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest use --add
npx -y firebase-tools@latest deploy --only firestore:rules
```
Ou cole o conteúdo de `firestore.rules` diretamente na aba **Firestore Database > Regras** no Console do Firebase e clique em **Publicar**.

## 4. Como trocar fotos genéricas e adicionar vídeos dos jogos
- Edite o arquivo [js/games-data.js](js/games-data.js):
  - Substitua os caminhos de `assets/placeholders/*.svg` ou `Pilar principal.jpeg` pelas fotos reais de cada jogo.
  - Para vídeos, salve o arquivo `.mp4` (ex.: `videos/dungeons-and-drinks.mp4`) e preencha `videoUrl: "videos/dungeons-and-drinks.mp4"` no respectivo jogo.
- Atualize também telefone, WhatsApp, e-mail e endereço no rodapé de [index.html](index.html).
